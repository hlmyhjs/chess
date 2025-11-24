export const getPieceAt = (boardGrid, x, y) => {
    if (x < 0 || x > 8 || y < 0 || y > 9) return null;
    return boardGrid[y][x];
};

export const countObstacles = (boardGrid, x1, y1, x2, y2) => {
    let c = 0;
    if (x1 === x2) {
        for (let i = Math.min(y1, y2) + 1; i < Math.max(y1, y2); i++) {
            if (boardGrid[i][x1]) c++;
        }
    } else if (y1 === y2) {
        for (let i = Math.min(x1, x2) + 1; i < Math.max(x1, x2); i++) {
            if (boardGrid[y1][i]) c++;
        }
    }
    return c;
};

export const isValidMove = (boardGrid, p, tx, ty) => {
    if (tx < 0 || tx > 8 || ty < 0 || ty > 9) return false;
    const t = getPieceAt(boardGrid, tx, ty);
    if (t && t.color === p.color) return false;

    const dx = tx - p.x, dy = ty - p.y, adx = Math.abs(dx), ady = Math.abs(dy);

    switch (p.type) {
        case 'r': return (dx === 0 || dy === 0) && countObstacles(boardGrid, p.x, p.y, tx, ty) === 0;
        case 'n': return (adx === 1 && ady === 2 || adx === 2 && ady === 1) && !getPieceAt(boardGrid, p.x + (adx === 2 ? dx / 2 : 0), p.y + (ady === 2 ? dy / 2 : 0));
        case 'b': return adx === 2 && ady === 2 && !getPieceAt(boardGrid, p.x + dx / 2, p.y + dy / 2) && ((p.color === 'r' && ty >= 5) || (p.color === 'b' && ty <= 4));
        case 'a': return adx === 1 && ady === 1 && tx >= 3 && tx <= 5 && ((p.color === 'r' && ty >= 7) || (p.color === 'b' && ty <= 2));
        case 'k': return (adx + ady === 1) && tx >= 3 && tx <= 5 && ((p.color === 'r' && ty >= 7) || (p.color === 'b' && ty <= 2));
        case 'c': const o = countObstacles(boardGrid, p.x, p.y, tx, ty); return (dx === 0 || dy === 0) && (t ? o === 1 : o === 0);
        case 'p': const f = p.color === 'r' ? -1 : 1; const crossed = p.color === 'r' ? p.y <= 4 : p.y >= 5; return (dy === f && dx === 0) || (crossed && dy === 0 && adx === 1);
    }
    return false;
};

export const checkKingFace = (boardGrid) => {
    let rk = null, bk = null;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
        const p = boardGrid[y][x];
        if (p && p.type === 'k') { if (p.color === 'r') rk = p; else bk = p; }
    }
    if (!rk || !bk || rk.x !== bk.x) return false;
    return countObstacles(boardGrid, rk.x, rk.y, bk.x, bk.y) === 0;
};

export const isSquareAttacked = (boardGrid, tx, ty, attackerColor) => {
    for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 9; x++) {
            const p = boardGrid[y][x];
            if (p && p.color === attackerColor) {
                if (isValidMove(boardGrid, p, tx, ty)) return true;
            }
        }
    }
    return false;
};

export const isKingInDanger = (boardGrid, color) => {
    let k = null;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
        const p = boardGrid[y][x];
        if (p && p.type === 'k' && p.color === color) { k = p; break; }
    }
    if (!k) return false;
    const enemyColor = color === 'r' ? 'b' : 'r';
    return isSquareAttacked(boardGrid, k.x, k.y, enemyColor);
};

export const getFen = (boardGrid, turn) => {
    let fen = '';
    for (let y = 0; y < 10; y++) {
        let empty = 0;
        for (let x = 0; x < 9; x++) {
            const p = boardGrid[y][x];
            if (p) {
                if (empty > 0) { fen += empty; empty = 0; }
                let code = { 'k': 'k', 'a': 'a', 'b': 'b', 'n': 'n', 'r': 'r', 'c': 'c', 'p': 'p' }[p.type];
                if (p.color === 'r') code = code.toUpperCase();
                fen += code;
            } else empty++;
        }
        if (empty > 0) fen += empty;
        if (y < 9) fen += '/';
    }
    return fen + ` ${turn} - - 0 1`;
};

export const getNotation = (p, fx, fy, tx, ty) => {
    const isRed = p.color === 'r';
    const rn = ['九', '八', '七', '六', '五', '四', '三', '二', '一'], bn = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const col = (x, c) => c === 'r' ? rn[x] : bn[x];
    let d = '', dst = ''; const dy = ty - fy;
    if (dy === 0) { d = '平'; dst = col(tx, p.color); }
    else { d = ((isRed && dy < 0) || (!isRed && dy > 0)) ? '进' : '退'; dst = ['n', 'b', 'a'].includes(p.type) ? col(tx, p.color) : (isRed ? ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][Math.abs(dy)] : Math.abs(dy)); }
    return `${p.char}${col(fx, p.color)}${d}${dst}`;
};
