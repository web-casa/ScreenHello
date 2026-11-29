/**
 * 区域效果（模糊/马赛克/脱敏遮罩/聚光）位图与样式生成器（M5.9/M5.10/M5.11 + 隐私打码增强）。
 *
 * 输入为共享底图快照 { data, width, height }（pixelRatio 2，见 baseSnapshot.js），
 * 输出与输入同尺寸的「处理后完整位图」，供效果 Rect 作 clip fill + offset 显示对应局部。
 *
 * 变体按 revision + 参数由 baseSnapshot.getVariant 缓存；底图变化时整体失效。
 * 全部处理 100% 本地完成，无任何网络请求。
 */

export const PRIVACY_EFFECT_TYPES = Object.freeze(['blur', 'mosaic', 'redact']);
export const REDACT_STYLES = Object.freeze(['solid', 'stripe', 'frosted']);

export const DEFAULT_EFFECTS = Object.freeze({
    blur: Object.freeze({ strength: 8, cornerRadius: 0 }),
    mosaic: Object.freeze({ blockSize: 12, cornerRadius: 0 }),
    redact: Object.freeze({ style: 'solid', color: '#111827', strength: 18, cornerRadius: 6 }),
    spotlight: Object.freeze({ overlayColor: '#ffffff', opacity: 0.5, cornerRadius: 0 }),
});

export const PRIVACY_PRESETS = Object.freeze([
    {
        id: 'soft-blur',
        label: '强力模糊',
        type: 'blur',
        effect: { strength: 18, cornerRadius: 8 },
    },
    {
        id: 'heavy-mosaic',
        label: '重度马赛克',
        type: 'mosaic',
        effect: { blockSize: 20, cornerRadius: 4 },
    },
    {
        id: 'solid-black',
        label: '纯黑脱敏',
        type: 'redact',
        effect: { style: 'solid', color: '#111827', strength: 18, cornerRadius: 6 },
    },
    {
        id: 'stripe-secret',
        label: '斜纹保密',
        type: 'redact',
        effect: { style: 'stripe', color: '#1e293b', strength: 18, cornerRadius: 6 },
    },
    {
        id: 'frosted-glass',
        label: '磨砂隐私',
        type: 'redact',
        effect: { style: 'frosted', color: '#0f172a', strength: 22, cornerRadius: 10 },
    },
]);

export const SPOTLIGHT_PRESETS = Object.freeze([
    {
        id: 'dark-focus',
        label: '深邃聚焦',
        effect: { overlayColor: '#000000', opacity: 0.55, cornerRadius: 10 },
    },
    {
        id: 'cinema-focus',
        label: '重度聚光',
        effect: { overlayColor: '#0f172a', opacity: 0.75, cornerRadius: 12 },
    },
    {
        id: 'light-mist',
        label: '柔和白雾',
        effect: { overlayColor: '#ffffff', opacity: 0.55, cornerRadius: 8 },
    },
]);

const clamp = (value, min, max, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

const safeHexColor = (value, fallback) => {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return trimmed;
    return fallback;
};

/**
 * 规范化任意区域效果的 effect 字段，确保历史项目与边界输入均落在合法范围。
 */
export function normalizeEffect(type, raw = {}) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const cornerRadius = Math.round(clamp(src.cornerRadius, 0, 1000, DEFAULT_EFFECTS[type]?.cornerRadius ?? 0));
    if (type === 'blur') {
        return {
            strength: Math.round(clamp(src.strength, 1, 40, DEFAULT_EFFECTS.blur.strength)),
            cornerRadius,
        };
    }
    if (type === 'mosaic') {
        return {
            blockSize: Math.round(clamp(src.blockSize, 4, 48, DEFAULT_EFFECTS.mosaic.blockSize)),
            cornerRadius,
        };
    }
    if (type === 'redact') {
        const style = REDACT_STYLES.includes(src.style) ? src.style : DEFAULT_EFFECTS.redact.style;
        return {
            style,
            color: safeHexColor(src.color, DEFAULT_EFFECTS.redact.color),
            strength: Math.round(clamp(src.strength, 6, 40, DEFAULT_EFFECTS.redact.strength)),
            cornerRadius,
        };
    }
    if (type === 'spotlight') {
        return {
            overlayColor: safeHexColor(src.overlayColor, '#000000'),
            opacity: Math.round(clamp(src.opacity, 0, 1, DEFAULT_EFFECTS.spotlight.opacity) * 100) / 100,
            cornerRadius,
        };
    }
    return {};
}

/**
 * 判断某个 shape 是否需要底图快照（模糊 / 马赛克 / 磨砂脱敏 / 放大镜）。
 */
export function shapeNeedsBaseSnapshot(shape) {
    if (!shape) return false;
    if (shape.type === 'Magnifier' || shape.type === 'blur' || shape.type === 'mosaic') return true;
    return shape.type === 'redact' && (shape.effect?.style === 'frosted');
}

/**
 * 将隐私打码标注在 blur / mosaic / redact 之间无损转换，保留几何与圆角。
 */
export function convertPrivacyEffect(shape, targetType, effectOverride = null) {
    if (!shape || !PRIVACY_EFFECT_TYPES.includes(shape.type) || !PRIVACY_EFFECT_TYPES.includes(targetType)) {
        return null;
    }
    const prevCornerRadius = shape.effect?.cornerRadius;
    const baseEffect = {
        ...DEFAULT_EFFECTS[targetType],
        ...(prevCornerRadius != null ? { cornerRadius: prevCornerRadius } : {}),
        ...(shape.type === targetType ? (shape.effect || {}) : {}),
        ...(effectOverride || {}),
    };
    return {
        ...shape,
        type: targetType,
        effect: normalizeEffect(targetType, baseEffect),
    };
}

/**
 * 解析 3/6/8 位 HEX 颜色为 RGB 分量，供斜纹明暗计算与磨砂着色复用。
 */
function parseHexRgb(hex, fallback = [17, 24, 39]) {
    const clean = safeHexColor(hex, '').slice(1);
    if (clean.length === 3 || clean.length === 4) {
        return [
            parseInt(clean[0] + clean[0], 16),
            parseInt(clean[1] + clean[1], 16),
            parseInt(clean[2] + clean[2], 16),
        ];
    }
    if (clean.length === 6 || clean.length === 8) {
        return [
            parseInt(clean.slice(0, 2), 16),
            parseInt(clean.slice(2, 4), 16),
            parseInt(clean.slice(4, 6), 16),
        ];
    }
    return fallback;
}

const stripePatternCache = new Map();

/**
 * 生成 45° 隐私保密斜纹 SVG data URL（高 DPI 无锯齿，底色强制不透明 6 位 RGB，导出零跨域污染）。
 */
export function buildStripePatternUrl(color = '#1e293b') {
    const [r, g, b] = parseHexRgb(color, [30, 41, 59]);
    const opaqueHex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    const cached = stripePatternCache.get(opaqueHex);
    if (cached) return cached;

    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const stripeColor = luminance > 0.62 ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)';
    const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">',
        `<rect width="16" height="16" fill="${opaqueHex}"/>`,
        `<path d="M-4,4 l8,-8 M0,16 l16,-16 M12,20 l8,-8" stroke="${stripeColor}" stroke-width="3.2"/>`,
        '</svg>',
    ].join('');
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    if (stripePatternCache.size >= 32) stripePatternCache.clear();
    stripePatternCache.set(opaqueHex, url);
    return url;
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('regionEffect: image load failed'));
        img.src = src;
    });
}

/**
 * 对底图快照施加高斯模糊。
 * @param strength 逻辑像素模糊半径；快照为 2x，故 canvas filter 半径 = strength * 2。
 */
export async function blurSnapshot(raw, strength = 8) {
    if (!raw || !raw.data) return raw;
    const img = await loadImage(raw.data);
    const canvas = document.createElement('canvas');
    canvas.width = raw.width;
    canvas.height = raw.height;
    const ctx = canvas.getContext('2d');
    const r = Math.max(0, Number(strength) || 0) * 2;
    ctx.filter = r > 0 ? `blur(${r}px)` : 'none';
    ctx.drawImage(img, 0, 0, raw.width, raw.height);
    return { data: canvas.toDataURL('image/png'), width: raw.width, height: raw.height };
}

/**
 * 对底图快照施加「磨砂隐私」效果：强高斯模糊 + 半透明色调遮罩，确保底层敏感文字无法辨识。
 */
export async function frostedSnapshot(raw, strength = 22, tintColor = '#0f172a') {
    if (!raw || !raw.data) return raw;
    const img = await loadImage(raw.data);
    const canvas = document.createElement('canvas');
    canvas.width = raw.width;
    canvas.height = raw.height;
    const ctx = canvas.getContext('2d');
    const r = Math.max(6, Number(strength) || 22) * 2;
    ctx.filter = `blur(${r}px)`;
    ctx.drawImage(img, 0, 0, raw.width, raw.height);
    ctx.filter = 'none';
    const [tr, tg, tb] = parseHexRgb(tintColor, [15, 23, 42]);
    ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, 0.28)`;
    ctx.fillRect(0, 0, raw.width, raw.height);
    return { data: canvas.toDataURL('image/png'), width: raw.width, height: raw.height };
}

/**
 * 将底图快照降采样到块分辨率（开启平滑做平均），再最近邻放大得到马赛克。
 * @param blockSize 逻辑像素块大小；快照为 2x，故每块占 blockSize * 2 个快照像素。
 */
export async function mosaicSnapshot(raw, blockSize = 12) {
    if (!raw || !raw.data) return raw;
    const img = await loadImage(raw.data);
    const blockPx = Math.max(2, Number(blockSize) || 12) * 2;
    const sw = Math.max(1, Math.round(raw.width / blockPx));
    const sh = Math.max(1, Math.round(raw.height / blockPx));
    // 先缩小：开启平滑，使每块取区域平均色
    const small = document.createElement('canvas');
    small.width = sw;
    small.height = sh;
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(img, 0, 0, sw, sh);
    // 再放大：关闭平滑，得到清晰的块状边缘
    const canvas = document.createElement('canvas');
    canvas.width = raw.width;
    canvas.height = raw.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, sw, sh, 0, 0, raw.width, raw.height);
    return { data: canvas.toDataURL('image/png'), width: raw.width, height: raw.height };
}

/**
 * 单个（圆角）矩形 SVG 路径。r<=0 退化为直角矩形。
 */
function roundedRectPath(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    if (r <= 0) {
        return `M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h} Z`;
    }
    return `M${x + r},${y} L${x + w - r},${y} A${r},${r} 0 0 1 ${x + w},${y + r} L${x + w},${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} L${x + r},${y + h} A${r},${r} 0 0 1 ${x},${y + h - r} L${x},${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
}

/**
 * 聚光遮罩路径（M5.11）：一个覆盖整张画布的矩形外环 + 一个圆角开口，
 * 配合 windingRule:'evenodd' 使开口成为镂空——填充区域为「全画布减开口」，
 * 用作半透明遮罩 fill，实现「遮罩覆盖全画布、开口透明」（acceptance N-46）。
 */
export function buildSpotlightPath(localX, localY, w, h, canvasW, canvasH, cornerRadius = 0) {
    const outer = `M${localX},${localY} L${localX + canvasW},${localY} L${localX + canvasW},${localY + canvasH} L${localX},${localY + canvasH} Z`;
    return outer + roundedRectPath(0, 0, w, h, cornerRadius);
}
