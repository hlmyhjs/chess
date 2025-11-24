import { initialPieces, starPositions, models } from './constants.js';
import { getPieceValue, getStarPath, getAvatar, getShortModelName } from './utils.js';
import { getPieceAt, countObstacles, isValidMove, checkKingFace, isSquareAttacked, isKingInDanger, getFen, getNotation } from './rules.js';
import { getAiDecision } from './ai.js';

const { createApp, ref, computed, onMounted, nextTick, watch } = Vue;

createApp({
    setup() {
        const pieces = ref([]);
        const turn = ref('r');
        const isGameActive = ref(false);
        const gameOver = ref(false);
        const winner = ref('');
        const lastTaunt = ref('');
        const fenHistory = ref([]);
        const aiTimer = ref(null);

        let boardGrid = Array(10).fill(null).map(() => Array(9).fill(null));

        const updateBoardGrid = () => {
            boardGrid = Array(10).fill(null).map(() => Array(9).fill(null));
            pieces.value.forEach(p => {
                if (p.x >= 0 && p.x < 9 && p.y >= 0 && p.y < 10) {
                    boardGrid[p.y][p.x] = p;
                }
            });
        };

        const isDrawerOpen = ref(false);
        const showSettings = ref(false);
        const showSaves = ref(false);
        const saveTab = ref('finished');
        const showWinModal = ref(false);
        const showVsAnim = ref(false);
        const moveHistory = ref([]);
        const lastMove = ref(null);
        const historyBox = ref(null);

        const apiKey = ref(localStorage.getItem('silicon_key') || '');
        const redPlayerType = ref('human');
        const blackPlayerType = ref('human');
        const redName = ref('');
        const blackName = ref('');
        const redAvatar = ref('');
        const blackAvatar = ref('');
        const redModel = ref('Qwen/Qwen2.5-72B-Instruct');
        const blackModel = ref('deepseek-ai/DeepSeek-V3');
        const isAiThinking = ref(false);
        const redMessage = ref(''); const redThought = ref('');
        const blackMessage = ref(''); const blackThought = ref('');

        const isReplayMode = ref(false);
        const replayMoves = ref([]);
        const currentStepIndex = ref(0);
        const isAutoPlaying = ref(false);
        const replayTimer = ref(null);
        const replaySpeed = ref(1000);
        const finishedGames = ref([]);
        const adjournedGames = ref([]);

        const initGame = async (keepSettings = false) => {
            clearTimeout(aiTimer.value);
            pieces.value = [];
            await nextTick();
            pieces.value = JSON.parse(JSON.stringify(initialPieces));
            updateBoardGrid();
            turn.value = 'r';
            moveHistory.value = [];
            fenHistory.value = [];
            lastMove.value = null;
            gameOver.value = false;
            showWinModal.value = false;
            isGameActive.value = false;
            isReplayMode.value = false;
            selectedPiece.value = null;
            redMessage.value = ''; blackMessage.value = ''; redThought.value = ''; blackThought.value = ''; lastTaunt.value = '';
        };

        const startGame = () => {
            isDrawerOpen.value = false;
            showVsAnim.value = true;
            setTimeout(() => {
                showVsAnim.value = false;
                isGameActive.value = true;
                checkAiTurn();
            }, 2500);
        };

        const resetGame = () => { if (confirm('确定要重置棋盘吗？')) initGame(true); };
        const loadStorage = () => {
            try {
                const f = localStorage.getItem('xq_finished'); if (f) finishedGames.value = JSON.parse(f);
                const a = localStorage.getItem('xq_adjourned'); if (a) adjournedGames.value = JSON.parse(a);
            } catch (e) { }
        };
        const pauseGame = () => {
            if (gameOver.value || moveHistory.value.length === 0) return;
            isGameActive.value = false;
            clearTimeout(aiTimer.value);
            const save = { id: Date.now(), date: new Date().toLocaleString(), pieces: JSON.parse(JSON.stringify(pieces.value)), turn: turn.value, moveHistory: JSON.parse(JSON.stringify(moveHistory.value)), redType: redPlayerType.value, blackType: blackPlayerType.value };
            adjournedGames.value.unshift(save); localStorage.setItem('xq_adjourned', JSON.stringify(adjournedGames.value));
            alert('已保存残局'); initGame();
        };
        const loadGame = async (game) => {
            showSaves.value = false;
            clearTimeout(aiTimer.value);
            if (saveTab.value === 'finished') {
                isReplayMode.value = true; replayMoves.value = game.moves || []; moveHistory.value = game.moves || []; currentStepIndex.value = 0;
                pieces.value = []; await nextTick(); pieces.value = JSON.parse(JSON.stringify(initialPieces));
                updateBoardGrid(); lastMove.value = null; isDrawerOpen.value = true;
            } else {
                pieces.value = []; await nextTick(); pieces.value = JSON.parse(JSON.stringify(game.pieces));
                updateBoardGrid(); turn.value = game.turn; moveHistory.value = game.moveHistory || []; lastMove.value = moveHistory.value.length > 0 ? moveHistory.value[moveHistory.value.length - 1] : null; redPlayerType.value = game.redType || 'human'; blackPlayerType.value = game.blackType || 'human'; isGameActive.value = false; adjournedGames.value = adjournedGames.value.filter(g => g.id !== game.id); localStorage.setItem('xq_adjourned', JSON.stringify(adjournedGames.value));
            }
        };
        const resumeGameAction = () => { isGameActive.value = true; isDrawerOpen.value = false; checkAiTurn(); };
        const saveSettings = () => { localStorage.setItem('silicon_key', apiKey.value); showSettings.value = false; };
        
        const getPlayerDesc = (color) => {
            const type = color === 'r' ? redPlayerType.value : blackPlayerType.value;
            const model = color === 'r' ? redModel.value : blackModel.value;
            if (type === 'ai') {
                return '🤖 ' + getShortModelName(model);
            }
            return '👤 Human Player';
        };

        const getGameStatus = (game) => {
            if (saveTab.value === 'finished') {
                return '🏆 ' + game.winner + '胜 | ' + (game.moves ? game.moves.length : 0) + '手';
            } else {
                const next = game.turn === 'r' ? '红' : '黑';
                const count = game.moveHistory ? game.moveHistory.length : 0;
                return '🛑 轮到:' + next + ' | ' + count + '手';
            }
        };

        const selectedPiece = ref(null);

        const makeMove = (p, tx, ty) => {
            const target = getPieceAt(boardGrid, tx, ty);
            const ox = p.x, oy = p.y;
            const targetIdx = target ? pieces.value.indexOf(target) : -1;

            p.x = tx; p.y = ty;
            if (targetIdx > -1) pieces.value.splice(targetIdx, 1);

            updateBoardGrid();

            const flyKing = checkKingFace(boardGrid);
            const suicide = isKingInDanger(boardGrid, p.color);

            if (flyKing || suicide) {
                p.x = ox; p.y = oy;
                if (target) pieces.value.splice(targetIdx, 0, target);
                updateBoardGrid();

                if (!isAiThinking.value) {
                    if (flyKing) alert('将帅不能照面');
                    else alert('不能送将（被将军）');
                }
                return false;
            }

            const note = getNotation(p, ox, oy, tx, ty);
            moveHistory.value.push({ color: p.color, text: note, from: { x: ox, y: oy }, to: { x: tx, y: ty }, pieceId: p.id, captured: target ? { ...target } : null });

            fenHistory.value.push(getFen(boardGrid, turn.value).split(' ')[0]);
            if (fenHistory.value.length > 12) fenHistory.value.shift();

            lastMove.value = moveHistory.value[moveHistory.value.length - 1];

            if (target && target.type === 'k') handleWin(p.color);
            else {
                turn.value = turn.value === 'r' ? 'b' : 'r';
                checkAiTurn();
            }
            selectedPiece.value = null;
            nextTick(() => { if (historyBox.value) historyBox.value.scrollTop = historyBox.value.scrollHeight; });
            return true;
        };

        const handleWin = (c) => {
            gameOver.value = true; isGameActive.value = false; winner.value = c === 'r' ? '红方' : '黑方';
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
            setTimeout(() => showWinModal.value = true, 1000);
            finishedGames.value.unshift({ id: Date.now(), date: new Date().toLocaleString(), winner: winner.value, moves: JSON.parse(JSON.stringify(moveHistory.value)) });
            localStorage.setItem('xq_finished', JSON.stringify(finishedGames.value));
        };

        const checkAiTurn = () => {
            if (!isGameActive.value || gameOver.value) return;
            const isAi = (turn.value === 'r' && redPlayerType.value === 'ai') || (turn.value === 'b' && blackPlayerType.value === 'ai');
            if (isAi) {
                clearTimeout(aiTimer.value);
                aiTimer.value = setTimeout(triggerAi, 800);
            }
        };

        const triggerAi = async () => {
            if (!isGameActive.value) { isAiThinking.value = false; return; }
            if (isAiThinking.value) return;
            isAiThinking.value = true;
            
            const color = turn.value;
            const model = color === 'r' ? redModel.value : blackModel.value;
            
            // Prepare context for AI
            // Note: boardGrid is passed by reference, but AI logic should not mutate it permanently.
            // AI logic in ai.js handles simulation carefully.
            const context = {
                boardGrid,
                pieces: pieces.value,
                turn: color,
                moveHistory: moveHistory.value,
                fenHistory: fenHistory.value,
                apiKey: apiKey.value,
                model: model,
                lastMove: lastMove.value,
                lastTaunt: lastTaunt.value
            };

            const result = await getAiDecision(context);
            
            if (result.move) {
                const p = pieces.value.find(x => x.id === result.move.id);
                if (p) {
                    if (result.thought) {
                        if (color === 'r') redThought.value = result.thought;
                        else blackThought.value = result.thought;
                    }
                    if (result.taunt) {
                        lastTaunt.value = result.taunt;
                        if (color === 'r') { redMessage.value = result.taunt; setTimeout(() => redMessage.value = '', 6000); }
                        else { blackMessage.value = result.taunt; setTimeout(() => blackMessage.value = '', 6000); }
                    }
                    makeMove(p, result.move.x, result.move.y);
                }
            } else {
                handleWin(color === 'r' ? 'b' : 'r');
            }
            
            isAiThinking.value = false;
        };

        const handleBoardClick = (x, y) => {
            if (isReplayMode.value || !isGameActive.value || isAiThinking.value) return;
            if ((turn.value === 'r' && redPlayerType.value === 'ai') || (turn.value === 'b' && blackPlayerType.value === 'ai')) return;
            if (selectedPiece.value && isValidMove(boardGrid, selectedPiece.value, x, y)) makeMove(selectedPiece.value, x, y);
        };
        const handlePieceClick = (p) => {
            if (isReplayMode.value || !isGameActive.value || isAiThinking.value) return;
            if ((turn.value === 'r' && redPlayerType.value === 'ai') || (turn.value === 'b' && blackPlayerType.value === 'ai')) return;
            if (p.color === turn.value) selectedPiece.value = p;
            else if (selectedPiece.value) handleBoardClick(p.x, p.y);
        };
        const undo = () => {
            if (moveHistory.value.length === 0) return;
            const steps = (redPlayerType.value === 'ai' || blackPlayerType.value === 'ai') ? 2 : 1;
            for (let i = 0; i < steps; i++) {
                if (moveHistory.value.length === 0) break;
                const last = moveHistory.value.pop();
                const p = pieces.value.find(x => x.id === last.pieceId);
                p.x = last.from.x; p.y = last.from.y;
                if (last.captured) pieces.value.push(last.captured);
                turn.value = last.color;
            }
            updateBoardGrid();
            lastMove.value = moveHistory.value.length > 0 ? moveHistory.value[moveHistory.value.length - 1] : null;
        };
        const exitReplay = () => { isReplayMode.value = false; isAutoPlaying.value = false; clearInterval(replayTimer.value); initGame(); };
        const replayNext = () => {
            if (currentStepIndex.value < replayMoves.value.length) {
                const m = replayMoves.value[currentStepIndex.value];
                const p = pieces.value.find(x => x.id === m.pieceId);
                p.x = m.to.x; p.y = m.to.y;
                if (m.captured) pieces.value.splice(pieces.value.findIndex(x => x.id === m.captured.id), 1);
                updateBoardGrid(); lastMove.value = m; currentStepIndex.value++;
            } else isAutoPlaying.value = false;
        };
        const replayPrev = () => {
            if (currentStepIndex.value > 0) {
                currentStepIndex.value--; pieces.value = JSON.parse(JSON.stringify(initialPieces));
                for (let i = 0; i < currentStepIndex.value; i++) {
                    const m = replayMoves.value[i]; const p = pieces.value.find(x => x.id === m.pieceId);
                    p.x = m.to.x; p.y = m.to.y; if (m.captured) pieces.value.splice(pieces.value.findIndex(x => x.id === m.captured.id), 1);
                }
                updateBoardGrid(); lastMove.value = currentStepIndex.value > 0 ? replayMoves.value[currentStepIndex.value - 1] : null;
            }
        };
        const replayFirst = () => { currentStepIndex.value = 0; pieces.value = JSON.parse(JSON.stringify(initialPieces)); updateBoardGrid(); lastMove.value = null; };
        const toggleAutoPlay = () => { isAutoPlaying.value = !isAutoPlaying.value; if (isAutoPlaying.value) replayTimer.value = setInterval(replayNext, replaySpeed.value); else clearInterval(replayTimer.value); };
        watch(replaySpeed, v => { if (isAutoPlaying.value) { clearInterval(replayTimer.value); replayTimer.value = setInterval(replayNext, v); } });
        
        const closeDrawer = () => isDrawerOpen.value = false;

        onMounted(() => { initGame(); loadStorage(); });

        return {
            pieces, turn, selectedPiece, moveHistory, lastMove, historyPairs: computed(() => { const l = isReplayMode.value ? replayMoves.value : moveHistory.value; if (!l) return []; const p = []; for (let i = 0; i < l.length; i += 2) p.push({ red: l[i].text, black: l[i + 1]?.text || '' }); return p; }),
            isGameActive, gameOver, winner, starPositions, showVsAnim,
            isDrawerOpen, closeDrawer, showSettings, showSaves, saveTab, showWinModal, historyBox,
            apiKey, redPlayerType, blackPlayerType, redName, blackName, redAvatar, blackAvatar, redModel, blackModel, models, isAiThinking, redMessage, blackMessage, redThought, blackThought,
            currentList: computed(() => saveTab.value === 'finished' ? finishedGames.value : adjournedGames.value),
            loadGame, isReplayMode, replaySpeed, isAutoPlaying, currentStepIndex,
            startGame, resetGame, pauseGame, resumeGameAction, saveSettings, undo, replayNext, replayPrev, replayFirst, toggleAutoPlay, exitReplay, handleBoardClick, handlePieceClick, 
            getAvatar: (c) => getAvatar(c, redAvatar.value, blackAvatar.value, redName.value, blackName.value), 
            getShortModelName, getStarPath,
            getPlayerDesc, getGameStatus
        };
    }
}).mount('#app');
