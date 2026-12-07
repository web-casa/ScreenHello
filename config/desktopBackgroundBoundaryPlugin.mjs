import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';

/**
 * 桌面端构建的背景素材边界插件。
 *
 * 22 张维护者提供的背景图（`bg-image-u01`…`u22`）仅获独立 Web 站使用确认，
 * 不得打进任何桌面安装包（DMG / NSIS / DEB / MSIX / MAS）。
 *
 * 因此在 `SCREENHELLO_TARGET=desktop` 构建期，将 `presetBackgrounds` 重定向到
 * `src/utils/presetBackgroundsDesktop.js`，仅打包 3 张项目原创自然背景（`n01`…`n03`）；
 * 桌面端打开含 `image_u01_v1`…`image_u22_v1` 的旧项目或预设时，
 * `normalizeBackgroundKey` 会安全回退为代码原生渐变（`default_1`）。
 */
const DESKTOP_PRESET_BACKGROUNDS = fileURLToPath(
    new URL('../src/utils/presetBackgroundsDesktop.js', import.meta.url),
);

export const desktopBackgroundBoundaryPlugin = () => ({
    name: 'screenhello-desktop-background-boundary',
    enforce: 'pre',
    resolveId(source) {
        if (/(?:^|\/)presetBackgrounds(?:\.js)?$/u.test(source)) {
            return path.resolve(DESKTOP_PRESET_BACKGROUNDS);
        }
        return null;
    },
});
