# Asset Provenance

ScreenHello's public source distribution only accepts visual assets that can
be redistributed with the source repository and built applications.

## Devices.css device shells (MIT, committed) — 2026-09-11

`src/assets/devicescss/` holds 18 device models (35 colour variants, 88 PNGs) rendered
from the MIT-licensed Devices.css v0.2.0 (`vendor/devices.css/`, Yan Zhu) by
`scripts/generate-devicescss-assets.mjs`. For each variant the script renders the CSS
shell and a thumbnail, measures the `.device-screen` box in the DOM, and renders one
screen alpha mask per model at the device's own size, so the existing bitmap device
pipeline (projection + mask clipping) needs no hand-authored geometry. Shells are
capped at 1440 px on the longest edge, thumbnails at 320 px.

Because the upstream stylesheet is MIT, these derivatives may be redistributed with
the source and the built applications (unlike the optional Surface/Monkr/Shoteasy
packs above). Naming follows the upstream stylesheet: real model names are used
nominatively, and the MacBook shells include the label the stylesheet draws. No
pre-download licence confirmation is shown for this family; the editor still shows
the author, source and licence links.

## Maintainer confirmation for the public website — 2026-09-08

After reviewing the outstanding asset list, the maintainer stated that all listed
assets were acceptable and requested this confirmation be recorded. This is
recorded as maintainer approval for use in ScreenHello's public Web deployment:

- Surface Studio and Surface Pro (Pro 8), including their derived masks.
- The five historical Shoteasy MacBook Pro, MacBook Air, iMac, iPad and iPhone PNGs.
- The nine Monkr MacBook Air M2 / iMac 24-inch color variants.
- The telephone Pixel 9 Pro derivative.
- The two supplied Apple webpage example screenshots (`101.webp` / `102.webp`).
- The 22 supplied backgrounds, three generated natural backgrounds, and the
  project illustrations discussed in the same review.

This records the maintainer's confirmation, not independent verification of
third-party rights. No additional rights-holder license evidence was supplied
in this confirmation. Existing source links, copyright notices, known license
terms and artwork-specific `unverified` metadata remain intact; unknown artwork
licenses are not changed to MIT. Earlier statements below about missing public
approval describe the prior review status: maintainer approval for this website
is now recorded, while independent permission verification remains distinct.
This does not authorize standalone asset redistribution, inclusion of optional
packs in the public source repository, or redistribution in library/desktop
packages. It also does not record an actual deployment or waive release gates.

## Web favicon and installation icons

The reviewed [Web icon manifest](config/webIconAssets.json) records six
verbatim RealFaviconGenerator outputs supplied by the maintainer from the
project's existing logo. The record pins source URL, source-logo SHA-256 and
every output SHA-256. No runtime request to the generator is made. Its two
transparent web-app PNGs are used as `any`, not the `maskable` purpose declared
in the downloaded manifest; existing opaque maskable artwork is retained.
The generator's separate `site.webmanifest` is not installed: this project
generates its own manifest through `vite-plugin-pwa`, and `scripts/audit-pwa-build.mjs`
requires exactly one `rel="manifest"` link and no `site.webmanifest`.
The 2026-09-12 replacement repointed the six icons, the master SVG and every
derived icon to a new RealFaviconGenerator package; the previous package is
retired.

## Optional local device pack (not included in public source)

The editor supports a separately installed `local-device-assets/` pack, ignored
by Git and excluded from the public export manifest. Local builds made while
the pack is installed include its PNG derivatives; they are not cleared for
public redistribution and the images are not relicensed under MIT.

- Surface Studio: Tony Thomas / Medialoot, [source](https://medialoot.com/item/surface-studio-mockup/),
  [Medialoot license](https://medialoot.com/member/license/).
- Surface Pro 8: MockupFree.co, [source](https://mockupfree.co/product/free-microsoft-surface-pro-8-mockup-psd-template/),
  [MockupFree license](https://mockupfree.co/licence/). Displayed as Surface Pro;
  the source generation and persisted `surface-pro-8` identifier are unchanged.
- Local PNGs are device-group and screen-mask derivatives of the supplied PSDs;
  they are not AI recreations. The original PSDs are not included in builds or
  project files. Download notices link to the original terms and do not grant
  permission or waive attribution requirements.
- A clean source build without the optional pack remains functional and omits
  unavailable device choices. See [integration notes](DOCS/raster-device-frames.md).

The optional pack may also contain five original PNGs recovered from local
Shoteasy history: MacBook Pro (`macbook-pro.png`, 1920×1266), MacBook Air
(`macbook-air.png`, 1920×1147), iMac (`imac.png`, 1920×1599), iPad (`ipad.png`,
1920×1425), and iPhone (`iphone.png`, 968×1920). Their direct source is the
[upstream Shoteasy project](https://github.com/ricocc/shoteasy); the original
artwork authors and specific licenses remain unverified. They are not approved
for public redistribution and are not asserted to be MIT artwork. They are
unchanged bitmap files, not AI recreations; masks are derived only at runtime.
The UI retains source links without a repeated verification-status warning;
the unverified status remains recorded here and in the asset registry. The code
license is not linked as the artwork license. These PNGs remain outside the public export.

The approved local DM0 sample pack additionally installs these bounded PNGs:

- MacBook Air M2 in silver, starlight, space gray and midnight, and iMac 24-inch
  in blue, orange, purple, source-named red (pink appearance) and silver. These
  nine files come from Monkr commit `33e69fb008d3ea53718ac19dae87260bd72c9cfb`,
  under [`static/devices`](https://github.com/blaineam/Monkr/tree/33e69fb008d3ea53718ac19dae87260bd72c9cfb/static/devices).
  Their original artwork authors and specific licenses are **unverified**;
  Monkr's code license is not asserted to cover this artwork. These are not the
  separate Apple official iMac M4 seven-color assets, which were not installed.
- Pixel 9 Pro derives from the static SVG in telephone commit
  `c1644a3d49dcd50ebf8c76306409c4b1d9b7a2b4`,
  [`pixel-9-pro.html.ts`](https://github.com/sneas/telephone/blob/c1644a3d49dcd50ebf8c76306409c4b1d9b7a2b4/packages/telephone/src/pixel-9-pro.html.ts).
  Copyright (c) 2024 Dimah Snisarenko, MIT. The simulated status-bar paths were
  removed; the body gradients, camera cutout and buttons were preserved. This
  is rasterized vector artwork, not a photographic asset or standard Pixel 9.
  The full license is retained in [third-party notices](THIRD_PARTY_NOTICES.md).
- All ten bodies are normalized to a maximum 1440-pixel edge, with separate
  maximum 320-pixel thumbnails. No hue filter creates substitute colors. The
  local installation manifest records the pinned source and output hashes.
  This optional pack, including Pixel, remains excluded from public source
  exports; this integration did not publish assets or authorize redistribution
  of the nine unverified Monkr images.

## Project assets

- `src/assets/backgrounds/bg-image-n01.webp` through `n03` and their
  `bg-thumb-*` derivatives are the three project-generated natural backgrounds
  selected by the maintainer (misty mountains, coast, dunes). They were generated
  from text descriptions, not downloaded stock photos or copies of a reference image.
- `src/assets/backgrounds/bg-image-u01.webp` through `u22` and their thumbnails
  derive from 22 unique maintainer-provided images explicitly approved for use
  in ScreenHello's Web deployment. This approval is recorded as project-use
  permission for the Web site, not an assertion of CC0, a third-party site
  license, or a new MIT license grant over the supplied artwork. Desktop builds
  (`SCREENHELLO_TARGET=desktop`: DMG, NSIS, DEB, MSIX, and MAS) exclude `u01`–`u22`
  at build time via `config/desktopBackgroundBoundaryPlugin.mjs` and only ship
  the three project-generated backgrounds (`n01`–`n03`); legacy desktop projects
  referencing `image_u01_v1`–`image_u22_v1` fall back to code-native gradients.
- The [background manifest](src/assets/backgrounds/manifest.json) records source
  hashes, provenance categories and derivative hashes/dimensions. The full images
  preserve original dimensions; only thumbnails are cropped. Before any separate
  public redistribution, retain the source permissions; this local integration
  does not itself publish or expand those permissions.

- `src/assets/logo.svg` is the project-supplied ScreenHello identity source
  provided for the 2026-09-12 brand replacement. It is the mark embedded in the
  1fa47eb9 RealFaviconGenerator package's `favicon.svg`, retained byte-for-byte
  apart from dropping the generator's fixed 356px `width`/`height` so viewBox
  scaling governs every renderer: SHA-256
  `a8858b539df4d4ac1663532e0ecb3e6b748d3dd743be73bc449cee37c43f6b91`.
- `src/assets/logo.png`, `src/assets/favicon.png`, `public/pwa-*.png` and
  `src-tauri/icons/*` derive from that one SVG through
  `scripts/generate-brand-assets.mjs` and the pinned Tauri CLI 2.11.4. This mark
  is round, centred and already carries its own visible padding, so UI,
  compatibility and desktop icons render the source viewport as-is; maskable
  icons scale the mark about the viewport centre (`0.4 / 0.579`) on an opaque
  `#111318` base so no artwork pixel leaves the safe circle. Paths and gradient
  colors are not redrawn. The SVG replaces the previous identity artwork and
  does not add a third-party icon pack.
  See [regeneration instructions](DOCS/development.md#品牌图标).
- `src/assets/demo-mobile.webp` and `src/assets/demo-desktop.webp` are original
  ScreenHello example screenshots of a fictional workspace UI ("Northstar"),
  deterministically rendered from self-contained HTML/CSS/SVG via
  `scripts/generate-demo-assets.mjs` (replaced on 2026-12-07 to remove the
  historical third-party Apple webpage screenshots). No third-party stock,
  brand, screenshot, or font asset is used, and no external request occurs when
  loading them. They are distributed with this project under the repository's
  MIT license. SHA-256:
  mobile `666e77be6c95ac18816256dc908c5d893373f80931124bca725d0d4b3d96ab8a`,
  desktop `bd9b77adc6a4d1640b5519b6a8b50343f1473958c39ce6a17d8f0125600ef557`.
- `src/assets/demo.jpg` is the historical ScreenHello example illustration,
  retained for existing codec experiments; the welcome button no longer uses it.
- `src/assets/ambient-import.webp` is a ScreenHello-specific decorative glass
  picture-frame illustration generated with OpenAI Image Gen on 2026-09-06
  from the project's selected Ambient Shelf design. No third-party stock,
  brand or font asset was used in this illustration. It is distributed with
  this project under the repository's MIT license; no separate third-party
  attribution is required. The bitmap has an opaque near-black background;
  the UI blends it into its theme surface, rather than claiming alpha. The
  original PNG was encoded as WebP at quality 88 for the core offline budget.
- `src/assets/blur.svg`, `src/assets/color.svg` and `src/assets/icon/*.svg` are
  interface assets inherited from the MIT-licensed Shoteasy source tree and
  modified or redistributed under the repository license.
- Legacy background presets and default device frames remain code-native
  gradients and vector geometry. The 25 newly selected image backgrounds above
  use separate stable identifiers and do not replace those legacy mappings.
- `tests/e2e/app.spec.js-snapshots/*.png` are deterministic screenshots and
  exports produced from repository fixtures, then visually reviewed as test
  baselines.

The former third-party gradient originals/thumbnails and the five legacy
branded device mockup sets were removed from the public distribution before the first public release.
Persisted background and frame identifiers remain readable, but resolve to
code-native replacements.

## Contributions

Do not add stock photos, icon packs, fonts, mockups, generated media or other
visual files without recording their source, author, exact license and any
required attribution here or in `THIRD_PARTY_NOTICES.md`. A link to a download
page is not a redistribution license.
# Public product illustrations

`public/site/before.svg`, `after.svg` and `social.svg` are original code-native schematic illustrations created for ScreenHello, with no third-party screenshot or device artwork. `social.png` is a 1200×630 raster derivative of `social.svg`, generated locally by `scripts/generate-site-social.mjs`. These illustrations are distributed under this repository's MIT licence. The product pages label the comparison as illustrative; it is not a screenshot of a branded device or a promise of an installed optional asset pack. The Web favicon remains governed by the existing brand-asset record.

## 文档操作截图（2026-09-13）

`docs-site/public/guide/{zh-CN,en-US}-{editor,export}.png` 是本仓库当前 Web 编辑器的真实浏览器截图（1440×960），展示内置示例和标准 PNG 导出面板。图片中可见的内置示例及可选设备缩略图沿用其原有来源和许可，不因此获得新的素材授权。文档图注说明非中文页面使用英文界面截图；截图由 `GuideImage.astro` 本地加载，不请求第三方图片服务。

## iPhone Duo 本地素材（2026-09-17）

用户提供的 Good Mockups iPhone Duo PSD 最初提取为四种样式；按用户后续要求，`scripts/extract-iphone-duo.py` 当前仅提取非手持横屏／竖屏两款，手持图片不再引入构建。源摘要固定在脚本中，输出摘要存于 gitignored 的 `local-device-assets/iphone-duo-provenance.json`。当前 `licenseStatus=unverified`，尚无软件再分发授权证据；PSD 与派生 PNG 不进入公开源码。详见 [来源、安装和边界](DOCS/iphone-duo.md)。
