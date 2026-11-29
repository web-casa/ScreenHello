/**
 * 零依赖本地 SVG 图标集（24×24 网格，currentColor，stroke 1.5，圆角端点）。
 * 替代原 mage-icons-react@0.7.0-beta（避免 beta 依赖、React 18 peer override 与本地 patch）。
 */
import { strokeProps } from './strokeProps';

export const CameraGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5l-2-3Z" />
        <circle cx="12" cy="13" r="3.5" />
    </svg>
);

export const CheckGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M5 12.5 9.5 17 19 7.5" />
    </svg>
);

export const ArrowDownLeftGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M17 7 7 17" />
        <path d="M16 17H7V8" />
    </svg>
);

export const ArrowsAllDirectionGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 3v18M3 12h18" />
        <path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </svg>
);

export const EditPenGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M16.862 4.487a2.1 2.1 0 1 1 2.97 2.97L8.5 18.79 4 20l1.21-4.5L16.862 4.487Z" />
        <path d="m14.5 6.85 2.65 2.65" />
    </svg>
);

export const RefreshReverseGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M3 12a9 9 0 1 0 3-6.708L3 8" />
        <path d="M3 3.5V8h4.5" />
    </svg>
);

export const RefreshGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M21 12a9 9 0 1 1-3-6.708L21 8" />
        <path d="M21 3.5V8h-4.5" />
    </svg>
);

export const ReloadGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M20 11a8 8 0 0 0-13.66-5.66L4 7.68" />
        <path d="M4 3.5v4.2h4.2" />
        <path d="M4 13a8 8 0 0 0 13.66 5.66L20 16.32" />
        <path d="M20 20.5v-4.2h-4.2" />
    </svg>
);

export const ChevronRightGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m9 6 6 6-6 6" />
    </svg>
);

export const ChevronDownGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m6 9 6 6 6-6" />
    </svg>
);

export const ChevronUpGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m6 15 6-6 6 6" />
    </svg>
);

export const ChevronLeftGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m15 6-6 6 6 6" />
    </svg>
);

export const ZoomInGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.85-3.85" />
        <path d="M11 8v6M8 11h6" />
    </svg>
);

export const ZoomOutGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.85-3.85" />
        <path d="M8 11h6" />
    </svg>
);

export const Box3dGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
        <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </svg>
);

export const LayoutGridGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
);

export const ImagePlusGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5" />
        <circle cx="8.5" cy="9" r="1.5" />
        <path d="m3 16 4.5-4.5a1.5 1.5 0 0 1 2.12 0L13 15" />
        <path d="M18 14v6M15 17h6" />
    </svg>
);

export const ClipboardGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="8" y="3" width="8" height="4" rx="1" />
        <path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
        <path d="M9 12h6M9 16h4" />
    </svg>
);

export const MaximizeGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" />
    </svg>
);

export const ArrowUpRightGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M7 17 17 7" />
        <path d="M8 7h9v9" />
    </svg>
);

export const ArrowDownRightGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M7 7 17 17" />
        <path d="M17 8v9H8" />
    </svg>
);

export const DownloadGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M12 4v11" />
        <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
        <path d="M4 17v2a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-2" />
    </svg>
);

export const CopyGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </svg>
);

export const SearchGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.85-3.85" />
    </svg>
);

export const SettingsGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="10" cy="17" r="2" />
    </svg>
);

export const ColorPickerGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="m14.5 5.5 4 4" />
        <path d="m13 4 7 7-1.4 1.4-1.6-1.6-7.6 7.6a2 2 0 0 1-1.1.56L4 19.8l.84-4.3a2 2 0 0 1 .56-1.1L13 6.8l-1.6-1.6L13 4Z" />
    </svg>
);

export const Trash2Glyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M4 7h16" />
        <path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
        <path d="M6.5 7 7.5 19.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7" />
        <path d="M10 11v6M14 11v6" />
    </svg>
);

export const MoonGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
    </svg>
);

export const RedactGlyph = ({ className }) => (
    <svg {...strokeProps} className={className}>
        <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
        <path d="m7.5 18.5 6-13M12.5 18.5l6-13M3.5 15.5l4.8-10" />
    </svg>
);
