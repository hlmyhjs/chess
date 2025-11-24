export const models = [
    { id: 'Qwen/Qwen2.5-72B-Instruct', name: '通义千问 2.5' },
    { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek V3' },
    { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct', name: 'Llama 3.1' }
];

export const initialPieces = [
    { id: 'br1', type: 'r', color: 'b', x: 0, y: 0, char: '車' }, { id: 'bn1', type: 'n', color: 'b', x: 1, y: 0, char: '馬' }, { id: 'bb1', type: 'b', color: 'b', x: 2, y: 0, char: '象' }, { id: 'ba1', type: 'a', color: 'b', x: 3, y: 0, char: '士' }, { id: 'bk', type: 'k', color: 'b', x: 4, y: 0, char: '將' }, { id: 'ba2', type: 'a', color: 'b', x: 5, y: 0, char: '士' }, { id: 'bb2', type: 'b', color: 'b', x: 6, y: 0, char: '象' }, { id: 'bn2', type: 'n', color: 'b', x: 7, y: 0, char: '馬' }, { id: 'br2', type: 'r', color: 'b', x: 8, y: 0, char: '車' },
    { id: 'bc1', type: 'c', color: 'b', x: 1, y: 2, char: '砲' }, { id: 'bc2', type: 'c', color: 'b', x: 7, y: 2, char: '砲' },
    { id: 'bp1', type: 'p', color: 'b', x: 0, y: 3, char: '卒' }, { id: 'bp2', type: 'p', color: 'b', x: 2, y: 3, char: '卒' }, { id: 'bp3', type: 'p', color: 'b', x: 4, y: 3, char: '卒' }, { id: 'bp4', type: 'p', color: 'b', x: 6, y: 3, char: '卒' }, { id: 'bp5', type: 'p', color: 'b', x: 8, y: 3, char: '卒' },
    { id: 'rr1', type: 'r', color: 'r', x: 0, y: 9, char: '車' }, { id: 'rn1', type: 'n', color: 'r', x: 1, y: 9, char: '馬' }, { id: 'rb1', type: 'b', color: 'r', x: 2, y: 9, char: '相' }, { id: 'ra1', type: 'a', color: 'r', x: 3, y: 9, char: '仕' }, { id: 'rk', type: 'k', color: 'r', x: 4, y: 9, char: '帥' }, { id: 'ra2', type: 'a', color: 'r', x: 5, y: 9, char: '仕' }, { id: 'rb2', type: 'b', color: 'r', x: 6, y: 9, char: '相' }, { id: 'rn2', type: 'n', color: 'r', x: 7, y: 9, char: '馬' }, { id: 'rr2', type: 'r', color: 'r', x: 8, y: 9, char: '車' },
    { id: 'rc1', type: 'c', color: 'r', x: 1, y: 7, char: '炮' }, { id: 'rc2', type: 'c', color: 'r', x: 7, y: 7, char: '炮' },
    { id: 'rp1', type: 'p', color: 'r', x: 0, y: 6, char: '兵' }, { id: 'rp2', type: 'p', color: 'r', x: 2, y: 6, char: '兵' }, { id: 'rp3', type: 'p', color: 'r', x: 4, y: 6, char: '兵' }, { id: 'rp4', type: 'p', color: 'r', x: 6, y: 6, char: '兵' }, { id: 'rp5', type: 'p', color: 'r', x: 8, y: 6, char: '兵' },
];

export const starPositions = [{ x: 1, y: 2 }, { x: 7, y: 2 }, { x: 0, y: 3 }, { x: 2, y: 3 }, { x: 4, y: 3 }, { x: 6, y: 3 }, { x: 8, y: 3 }, { x: 1, y: 7 }, { x: 7, y: 7 }, { x: 0, y: 6 }, { x: 2, y: 6 }, { x: 4, y: 6 }, { x: 6, y: 6 }, { x: 8, y: 6 }];

export const openings = [
    { name: '中炮局', moves: [{ id: 'rc1', x: 4, y: 7 }, { id: 'rc2', x: 4, y: 7 }] },
    { name: '飞相局', moves: [{ id: 'rb1', x: 4, y: 7 }, { id: 'rb2', x: 4, y: 7 }] },
    { name: '起马局', moves: [{ id: 'rn1', x: 2, y: 7 }, { id: 'rn2', x: 6, y: 7 }] },
    { name: '仙人指路', moves: [{ id: 'rp2', x: 2, y: 5 }, { id: 'rp4', x: 6, y: 5 }] }
];
