/**
 * 图标统一映射层（M2.9）。
 *
 * 全部图标采用零外部依赖的本地 24×24 SVG 组件（currentColor、stroke 1.5、圆角端点），
 * 视觉网格与风格完全一致，且不再依赖测试版第三方图标库与本地 patch。
 *
 * 统一 wrap() 包装层对外暴露统一调用方式：
 *   <Icon.X size={16} className aria-hidden onClick />
 * size（数字）通过外层 span 的内联宽高承载，内部 svg 以 w-full/h-full 撑满，
 * CSS 覆盖 svg 固定的 width/height 属性；aria-hidden 与事件透传到外层 span。
 */
/* eslint-disable react-refresh/only-export-components -- default 导出是命名空间对象（<Icon.X />，M2.9 锁定的适配层 API），非单组件文件 */
import { cn } from '@utils/utils';
import { strokeProps } from './icons/strokeProps';
import {
    CameraGlyph,
    CheckGlyph,
    ArrowDownLeftGlyph,
    ArrowsAllDirectionGlyph,
    EditPenGlyph,
    RefreshReverseGlyph,
    RefreshGlyph,
    ReloadGlyph,
    ChevronRightGlyph,
    ChevronDownGlyph,
    ChevronUpGlyph,
    ChevronLeftGlyph,
    ZoomInGlyph,
    ZoomOutGlyph,
    Box3dGlyph,
    LayoutGridGlyph,
    ImagePlusGlyph,
    ClipboardGlyph,
    MaximizeGlyph,
    ArrowUpRightGlyph,
    ArrowDownRightGlyph,
    DownloadGlyph,
    CopyGlyph,
    SearchGlyph,
    SettingsGlyph,
    ColorPickerGlyph,
    Trash2Glyph,
    MoonGlyph,
    RedactGlyph,
} from './icons/glyphs';

// The upstream Sun SVG contains a fixed clipPath ID. The rays fit inside the
// viewBox, so this equivalent ID-free glyph is safe across editor instances.
const SunGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="12" cy="12" r="5.885" />
        <path d="M1.5 12h1.22M21.29 12h1.21M12 1.5v1.22M12 21.29v1.21M4.58 4.58l.86.86M18.56 18.56l.86.86M18.56 5.44l.86-.86M4.58 19.42l.86-.86" />
    </svg>
);

const SquareGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="4" y="4" width="16" height="16" rx="1.5" />
    </svg>
);
const SquareFillGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="4.75" y="4.75" width="14.5" height="14.5" rx="1.5" fill="currentColor" stroke="none" />
    </svg>
);
const CircleGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="12" cy="12" r="8" />
    </svg>
);
const SlashGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <line x1="5" y1="19" x2="19" y2="5" />
    </svg>
);
const SmileGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <line x1="9" y1="9.5" x2="9.01" y2="9.5" />
        <line x1="15" y1="9.5" x2="15.01" y2="9.5" />
    </svg>
);
// lucide crop：与共享 strokeProps 仅描边略粗（1.75），覆盖 strokeWidth 即可
const CropGlyph = ({ className }) => (
    <svg {...strokeProps} strokeWidth={1.75} className={className}>
        <path d="M6 2v14a2 2 0 0 0 2 2h14" />
        <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
);
// 水平翻转：中线 + 两个相对三角
const FlipHorizontalGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <line x1="12" y1="3" x2="12" y2="21" />
        <path d="M8 8L3 12l5 4z" fill="currentColor" stroke="none" />
        <path d="M16 8l5 4-5 4z" fill="currentColor" stroke="none" />
    </svg>
);
const FlipVerticalGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <line x1="3" y1="12" x2="21" y2="12" />
        <path d="M8 8L12 3l4 5z" fill="currentColor" stroke="none" />
        <path d="M8 16l4 5 4-5z" fill="currentColor" stroke="none" />
    </svg>
);
// 日落（HDR）：下沉箭头 + 半圆太阳 + 地平线
const SunsetGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 4v4" />
        <path d="M9.5 6L12 8.5 14.5 6" />
        <path d="M7 18a5 5 0 0 1 10 0" />
        <path d="M3 18h18" />
    </svg>
);
const TypeGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M4 7V4h16v3" />
        <path d="M9 20h6" />
        <path d="M12 4v16" />
    </svg>
);
const CodeGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M16 18l6-6-6-6" />
        <path d="M8 6l-6 6 6 6" />
    </svg>
);
const ImagePlayGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M10 8.5v7l6-3.5z" fill="currentColor" stroke="none" />
    </svg>
);
const ListCollapseGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <line x1="10" y1="6" x2="20" y2="6" />
        <line x1="10" y1="12" x2="20" y2="12" />
        <line x1="10" y1="18" x2="20" y2="18" />
        <path d="M6 9L3.5 6.5 6 4" />
        <line x1="3.5" y1="6.5" x2="3.5" y2="13" />
    </svg>
);
// lucide undo-2：回退箭头 + 挂钩弧线
const Undo2Glyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
    </svg>
);
// lucide redo-2：前进箭头 + 挂钩弧线
const Redo2Glyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m15 14 5-5-5-5" />
        <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" />
    </svg>
);
// lucide arrow-left-to-line：收起工具栏——左竖线 + 指左箭头
const CollapseGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M3 19V5" />
        <path d="m13 6-6 6 6 6" />
        <path d="M7 12h14" />
    </svg>
);
// lucide upload：上传——向上箭头 + 底部托盘
const UploadGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 3v12" />
        <path d="m7 8 5-5 5 5" />
        <path d="M20 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2" />
    </svg>
);

const EyeGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeOffGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
        <path d="m2 2 20 20" />
    </svg>
);

/**
 * 包装任意图标（mage 或自绘）为统一 API。
 * size→外层 span 内联宽高；svg 以 w-full/h-full 撑满（CSS 覆盖固定 24×24）。
 */
const wrap = (Glyph) => (
    function WrappedIcon({ size, className, style, ...rest }) {
        const mergedStyle = size != null ? { width: size, height: size, ...style } : style;
        return (
            <span
                className={cn('inline-flex items-center justify-center shrink-0 leading-none', className)}
                style={mergedStyle}
                {...rest}
            >
                <Glyph className="block w-full h-full" />
            </span>
        );
    }
);

// 模糊：同心圆表示失焦
const BlurGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="12" cy="12" r="3.2" />
        <circle cx="12" cy="12" r="7.6" opacity="0.5" />
    </svg>
);
// 马赛克：四宫格
const MosaicGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </svg>
);
// 聚光：中心圆 + 放射光线
const SpotlightGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="12" cy="12" r="4" />
        <line x1="12" y1="2" x2="12" y2="4.6" />
        <line x1="12" y1="19.4" x2="12" y2="22" />
        <line x1="2" y1="12" x2="4.6" y2="12" />
        <line x1="19.4" y1="12" x2="22" y2="12" />
        <line x1="4.9" y1="4.9" x2="6.8" y2="6.8" />
        <line x1="17.2" y1="17.2" x2="19.1" y2="19.1" />
        <line x1="19.1" y1="4.9" x2="17.2" y2="6.8" />
        <line x1="6.8" y1="17.2" x2="4.9" y2="19.1" />
    </svg>
);

export default {
    Camera: wrap(CameraGlyph),
    Check: wrap(CheckGlyph),
    Square: wrap(SquareGlyph),
    SquareFill: wrap(SquareFillGlyph),
    Circle: wrap(CircleGlyph),
    Slash: wrap(SlashGlyph),
    MoveDownLeft: wrap(ArrowDownLeftGlyph),
    Pencil: wrap(EditPenGlyph),
    Smile: wrap(SmileGlyph),
    Undo: wrap(RefreshReverseGlyph),
    Redo: wrap(RefreshGlyph),
    Undo2: wrap(Undo2Glyph),
    Redo2: wrap(Redo2Glyph),
    Collapse: wrap(CollapseGlyph),
    Upload: wrap(UploadGlyph),
    Eye: wrap(EyeGlyph),
    EyeOff: wrap(EyeOffGlyph),
    Reload: wrap(ReloadGlyph),
    ChevronRight: wrap(ChevronRightGlyph),
    ChevronDown: wrap(ChevronDownGlyph),
    ChevronUp: wrap(ChevronUpGlyph),
    ChevronLeft: wrap(ChevronLeftGlyph),
    RotateCcw: wrap(RefreshReverseGlyph),
    ZoomIn: wrap(ZoomInGlyph),
    ZoomOut: wrap(ZoomOutGlyph),
    Hand: wrap(ArrowsAllDirectionGlyph),
    Crop: wrap(CropGlyph),
    FlipHorizontal2: wrap(FlipHorizontalGlyph),
    FlipVertical2: wrap(FlipVerticalGlyph),
    Sunset: wrap(SunsetGlyph),
    Box: wrap(Box3dGlyph),
    LayoutGrid: wrap(LayoutGridGlyph),
    ImagePlus: wrap(ImagePlusGlyph),
    Type: wrap(TypeGlyph),
    CodeXml: wrap(CodeGlyph),
    ClipboardPaste: wrap(ClipboardGlyph),
    ImagePlay: wrap(ImagePlayGlyph),
    Maximize: wrap(MaximizeGlyph),
    ListCollapse: wrap(ListCollapseGlyph),
    ArrowUpRight: wrap(ArrowUpRightGlyph),
    ArrowDownRight: wrap(ArrowDownRightGlyph),
    Download: wrap(DownloadGlyph),
    ImageDown: wrap(DownloadGlyph),
    Copy: wrap(CopyGlyph),
    Settings2: wrap(SettingsGlyph),
    Pipette: wrap(ColorPickerGlyph),
    Trash2: wrap(Trash2Glyph),
    Sun: wrap(SunGlyph),
    Moon: wrap(MoonGlyph),
    Magnifier: wrap(SearchGlyph),
    MessageCirclePlus: wrap(SearchGlyph),
    Blur: wrap(BlurGlyph),
    Mosaic: wrap(MosaicGlyph),
    Redact: wrap(RedactGlyph),
    Spotlight: wrap(SpotlightGlyph),
};
