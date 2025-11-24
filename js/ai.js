import { isValidMove, checkKingFace, isKingInDanger, isSquareAttacked, getFen, getNotation } from './rules.js';
import { getPieceValue } from './utils.js';
import { openings } from './constants.js';

export async function getAiDecision(context) {
    const {
        boardGrid,
        pieces,
        turn,
        moveHistory,
        fenHistory,
        apiKey,
        model,
        lastMove,
        lastTaunt
    } = context;

    const color = turn;
    const enemyColor = color === 'r' ? 'b' : 'r';

    // --- 核心优化: 混合开局策略 (50% 概率查表, 50% 概率AI思考) ---
    const useOpeningBook = Math.random() > 0.5;

    if (color === 'r' && moveHistory.length === 0 && useOpeningBook) {
        const chosenOpening = openings[Math.floor(Math.random() * openings.length)];
        const chosenMove = chosenOpening.moves[Math.floor(Math.random() * chosenOpening.moves.length)];
        const p = pieces.find(x => x.id === chosenMove.id);
        if (p) {
            return {
                move: { id: p.id, x: chosenMove.x, y: chosenMove.y },
                thought: `经典开局：${chosenOpening.name}`,
                taunt: "请指教！"
            };
        }
    }

    // Analyze board
    let enemyKing = null;
    let enemyPiecesCount = 0;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
        const p = boardGrid[y][x];
        if (p && p.color !== color) {
            enemyPiecesCount++;
            if (p.type === 'k') enemyKing = p;
        }
    }
    const isEndgame = enemyPiecesCount < 5;

    let myLastMove = null;
    for (let i = moveHistory.length - 1; i >= 0; i--) {
        if (moveHistory[i].color === color) { myLastMove = moveHistory[i]; break; }
    }

    const validMoves = [];
    const myPieces = pieces.filter(p => p.color === color);

    for (let p of myPieces) {
        for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
            if (isValidMove(boardGrid, p, x, y)) {
                const t = boardGrid[y][x];
                const ox = p.x, oy = p.y;

                // Simulate move
                boardGrid[oy][ox] = null;
                boardGrid[y][x] = p;
                p.x = x; p.y = y;

                let safe = true;
                if (checkKingFace(boardGrid)) safe = false;
                if (safe && isKingInDanger(boardGrid, color)) safe = false;

                let isBlunder = false;
                if (safe) {
                    if (isSquareAttacked(boardGrid, x, y, enemyColor)) {
                        const myVal = getPieceValue(p.type);
                        const targetVal = t ? getPieceValue(t.type) : 0;
                        if (targetVal === 0) isBlunder = true;
                        else if (myVal > targetVal + 20) isBlunder = true;
                    }
                }

                let givesCheck = false;
                if (safe) {
                    if (isKingInDanger(boardGrid, enemyColor)) givesCheck = true;
                }

                let isRepetition = false;
                if (safe) {
                    const nextFen = getFen(boardGrid, turn === 'r' ? 'b' : 'r').split(' ')[0]; // Note: getFen logic in original code uses current turn, but here we simulated a move so turn would switch. 
                    // However, getFen implementation in rules.js takes 'turn' as argument.
                    // The original code used `getFen().split(' ')[0]`. `getFen` used `turn.value`.
                    // If we simulate move, the FEN should reflect the board state.
                    // The repetition check is against `fenHistory`.
                    if (fenHistory.filter(f => f === nextFen).length >= 2) {
                        isRepetition = true;
                    }
                }

                let isAdvancing = false;
                let isStrongAttack = false;
                if (enemyKing && safe && isEndgame) {
                    const oldDist = Math.abs(ox - enemyKing.x) + Math.abs(oy - enemyKing.y);
                    const newDist = Math.abs(x - enemyKing.x) + Math.abs(y - enemyKing.y);
                    if (newDist < oldDist) {
                        isAdvancing = true;
                        if (['r', 'n', 'c'].includes(p.type)) isStrongAttack = true;
                    }
                }

                let isBacktracking = false;
                if (myLastMove && myLastMove.pieceId === p.id && myLastMove.from.x === x && myLastMove.from.y === y) isBacktracking = true;

                // Restore
                p.x = ox; p.y = oy;
                boardGrid[oy][ox] = p;
                boardGrid[y][x] = t;

                if (safe) {
                    if ((!isRepetition || t) && !isBacktracking) {
                        let suffix = '';
                        if (t) suffix += ' [吃]';
                        if (givesCheck) suffix += ' [将军]';
                        if (isBlunder) suffix += ' [送子]';
                        else if (isStrongAttack) suffix += ' [绝杀势]';
                        else if (isAdvancing) suffix += ' [推进]';

                        validMoves.push({
                            id: p.id, x, y,
                            notation: getNotation(p, ox, oy, x, y) + suffix,
                            isCapture: !!t,
                            isCheck: givesCheck,
                            isKing: p.type === 'k',
                            isRepetition: isRepetition,
                            isAdvancing: isAdvancing,
                            isStrongAttack: isStrongAttack,
                            isBlunder: isBlunder
                        });
                    }
                }
            }
        }
    }

    if (validMoves.length === 0) {
        return { move: null, thought: '无路可走', taunt: '认输了' };
    }

    try {
        const fen = getFen(boardGrid, turn);
        const opponentMove = lastMove ? `对手上一手: ${lastMove.text}` : '开局';
        const opponentTaunt = lastTaunt ? `对手上一次说: "${lastTaunt}"` : '对手保持沉默';

        const prompt = {
            model: model,
            messages: [
                {
                    role: "system", content: `你是一位中国象棋大师。
请根据FEN和合法走法列表选出最佳一步。
决策优先级(绝对严格):
1. 【绝杀】如果能造成[将军]且对手无路可走，必须选！
2. 【将军】优先选择带有 [将军] 标记的走法。
3. 【强攻】残局优先选择 [绝杀势] (车马炮逼近)。
4. 【吃子】选择 [吃] 标记的走法。
5. 【避险】严禁选择 [送子] 标记的走法，除非是绝杀弃子！
6. 【稳健】非受迫不移动老将。

规则：
1. 返回标准JSON字符串。
2. 格式：{ "idx": 整数索引, "thought": "战术思路(20字内)", "taunt": "垃圾话(20字内)" }` },
                { role: "user", content: `FEN: ${fen}\n${opponentMove}\n${opponentTaunt}\n合法移动列表: ${JSON.stringify(validMoves.map((m, i) => `${i}:${m.notation}`))}` }
            ],
            temperature: 0.7
        };

        const res = await fetch('https://api.siliconflow.cn/v1/chat/completions', { method: 'POST', headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(prompt) });
        const data = await res.json();

        let raw = data.choices[0].message.content;
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) raw = jsonMatch[0];

        let content;
        try {
            content = JSON.parse(raw);
        } catch (e) {
            const idxMatch = raw.match(/"idx"\s*:\s*(\d+)/);
            if (idxMatch) content = { idx: parseInt(idxMatch[1]), thought: "战术复杂...", taunt: "..." };
            else throw new Error("无法解析AI返回内容");
        }

        let move = validMoves[content.idx];

        // 核心优化: 智能兜底 + 防送子拦截
        if (!move ||
            (move.isKing && !move.isCheck && !move.isCapture && validMoves.length > 1) ||
            (move.isBlunder && !move.isCheck && validMoves.some(m => !m.isBlunder))
        ) {
            let safeMoves = validMoves.filter(m => !m.isKing && !m.isBlunder);
            if (safeMoves.length === 0) safeMoves = validMoves.filter(m => !m.isKing);
            if (safeMoves.length === 0) safeMoves = validMoves;

            let betterMove = safeMoves.find(m => m.isCheck);
            if (!betterMove) betterMove = safeMoves.find(m => m.isStrongAttack);
            if (!betterMove) betterMove = safeMoves.find(m => m.isCapture);
            if (!betterMove && isEndgame) betterMove = safeMoves.find(m => m.isAdvancing);

            if (!betterMove && safeMoves.length > 0) {
                betterMove = safeMoves[Math.floor(Math.random() * safeMoves.length)];
            }

            if (betterMove) move = betterMove;
            else move = validMoves[Math.floor(Math.random() * validMoves.length)];
        }

        return {
            move: { id: move.id, x: move.x, y: move.y },
            thought: content.thought,
            taunt: content.taunt
        };

    } catch (e) {
        console.error("AI Error:", e);
        // 掉线兜底
        let r;
        if (moveHistory.length < 2) {
            const openers = validMoves.filter(m => m.id.includes('c') || m.id.includes('n'));
            if (openers.length > 0) r = openers[Math.floor(Math.random() * openers.length)];
        }
        if (!r) {
            let safeMoves = validMoves.filter(m => !m.isBlunder && !m.isKing);
            if (safeMoves.length === 0) safeMoves = validMoves;
            r = safeMoves.find(m => m.isCheck || m.isCapture || m.isStrongAttack);
            if (!r) r = safeMoves[Math.floor(Math.random() * safeMoves.length)];
        }
        return {
            move: { id: r.id, x: r.x, y: r.y },
            thought: "网络波动，自动行棋",
            taunt: "..."
        };
    }
}
