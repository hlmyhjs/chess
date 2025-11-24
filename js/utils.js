export const getPieceValue = (type) => {
    const values = { k: 10000, r: 90, n: 45, c: 45, b: 20, a: 20, p: 10 };
    return values[type] || 0;
};

export const getStarPath = (cx, cy) => {
    const x = 5 + cx * 10, y = 5 + cy * 10, d = 2, l = 3;
    let path = "";
    if (cx > 0) path += `M${x - d} ${y - d - l} V${y - d} H${x - d - l} `;
    if (cx < 8) path += `M${x + d} ${y - d - l} V${y - d} H${x + d + l} `;
    if (cx > 0) path += `M${x - d} ${y + d + l} V${y + d} H${x - d - l} `;
    if (cx < 8) path += `M${x + d} ${y + d + l} V${y + d} H${x + d + l} `;
    return path;
};

export const getShortModelName = (id) => {
    if (id.includes('Qwen')) return 'Qwen';
    if (id.includes('DeepSeek')) return 'DeepSeek';
    if (id.includes('Llama')) return 'Llama';
    return 'AI';
};

export const getAvatar = (color, redAvatar, blackAvatar, redName, blackName) => {
    const custom = color === 'r' ? redAvatar : blackAvatar;
    if (custom) return custom;
    const seed = color === 'r' ? (redName || 'red') : (blackName || 'black');
    return `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=transparent`;
};
