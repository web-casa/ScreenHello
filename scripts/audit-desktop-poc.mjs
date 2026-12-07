import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const read = (repositoryPath) => readFile(path.join(root, repositoryPath), 'utf8');
const parseJson = async (repositoryPath) => JSON.parse(await read(repositoryPath));

const packageJson = await parseJson('package.json');
const config = await parseJson('src-tauri/tauri.conf.json');
const releaseConfig = await parseJson('src-tauri/tauri.phase9.conf.json');
const capability = await parseJson('src-tauri/capabilities/main.json');
const cargoToml = await read('src-tauri/Cargo.toml');
const cargoLock = await read('src-tauri/Cargo.lock');
const buildScript = await read('src-tauri/build.rs');
const rustSource = await read('src-tauri/src/lib.rs');
const nativeFileSource = await read('src-tauri/src/native_files.rs');
const captureSource = await read('src-tauri/src/desktop_capture.rs');
const desktopStateSource = await read('src-tauri/src/desktop_state.rs');
const systemSource = await read('src-tauri/src/desktop_system.rs');
const localeSource = await read('src-tauri/src/native_locale.rs');
const exitSource = await read('src-tauri/src/desktop_exit.rs');

const expectEqual = (actual, expected, id) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(id);
};

expectEqual(packageJson.devDependencies?.['@tauri-apps/api'], '2.12.5', 'tauri-api-version-not-pinned');
expectEqual(packageJson.devDependencies?.['@tauri-apps/cli'], '2.12.6', 'tauri-cli-version-not-pinned');
expectEqual(packageJson.devDependencies?.['@tauri-apps/plugin-clipboard-manager'], '2.5.0', 'tauri-clipboard-version-not-pinned');
expectEqual(cargoToml.match(/^rust-version\s*=\s*"(?<version>[^"]+)"\s*$/mu)?.groups?.version, '1.90', 'desktop-rust-msrv-not-pinned');
const desktopCargoVersion = cargoToml.match(/^version\s*=\s*"(?<version>[^"]+)"\s*$/mu)?.groups?.version;
const desktopLockVersion = cargoLock.match(/\[\[package\]\]\s*\nname = "screenhello-desktop"\s*\nversion = "(?<version>[^"]+)"/u)?.groups?.version;
expectEqual(config.version, packageJson.version, 'desktop-tauri-version-source-mismatch');
expectEqual(desktopCargoVersion, packageJson.version, 'desktop-cargo-version-source-mismatch');
expectEqual(desktopLockVersion, packageJson.version, 'desktop-cargo-lock-version-source-mismatch');
expectEqual(packageJson.scripts?.['desktop:web:dev'], 'cross-env SCREENHELLO_TARGET=desktop vite', 'desktop-dev-script-invalid');
expectEqual(packageJson.scripts?.['desktop:web:build'], 'pnpm check:antd-css && cross-env SCREENHELLO_TARGET=desktop vite build', 'desktop-build-script-invalid');
expectEqual(packageJson.scripts?.['desktop:build'], 'tauri build --no-bundle --ci', 'desktop-native-build-script-invalid');
expectEqual(packageJson.scripts?.['desktop:test:runtime'], 'cross-env WEBKIT_DISABLE_COMPOSITING_MODE=1 xvfb-run -a dbus-run-session -- node scripts/test-desktop-runtime.mjs', 'desktop-runtime-test-script-invalid');
expectEqual(config.build?.frontendDist, '../dist-desktop', 'desktop-frontend-dist-invalid');
expectEqual(config.build?.devUrl, 'http://localhost:1420', 'desktop-dev-url-invalid');
expectEqual(config.build?.removeUnusedCommands, true, 'desktop-unused-commands-not-removed');
expectEqual(config.app?.security?.capabilities, ['main-desktop'], 'desktop-capability-selection-invalid');
expectEqual(config.app?.windows?.map((window) => window.label), ['main'], 'desktop-window-list-not-minimal');
expectEqual(capability.windows, ['main'], 'desktop-capability-window-scope-invalid');
expectEqual(capability.platforms, ['linux', 'macOS', 'windows'], 'desktop-capability-platform-scope-invalid');
const expectedCommands = [
    'desktop_environment',
    'desktop_open_help',
    'desktop_state_status',
    'desktop_set_locale',
    'desktop_set_theme',
    'desktop_pick_files',
    'desktop_read_file',
    'desktop_choose_save_file',
    'desktop_write_file',
    'desktop_write_begin',
    'desktop_write_chunk',
    'desktop_write_finish',
    'desktop_write_abort',
    'desktop_release_file',
    'desktop_capture_capability',
    'desktop_list_capture_sources',
    'desktop_capture_source',
    'desktop_capture_primary',
    'desktop_release_capture_sources',
    'desktop_system_status',
    'desktop_subscribe_system_events',
    'desktop_unsubscribe_system_events',
    'desktop_subscribe_exit_requests',
    'desktop_unsubscribe_exit_requests',
    'desktop_resolve_exit_request',
];
const expectedPermissions = [
    'allow-desktop-environment',
    'allow-desktop-open-help',
    'allow-desktop-state-status',
    'allow-desktop-set-locale',
    'allow-desktop-set-theme',
    'allow-desktop-pick-files',
    'allow-desktop-read-file',
    'allow-desktop-choose-save-file',
    'allow-desktop-write-file',
    'allow-desktop-write-begin',
    'allow-desktop-write-chunk',
    'allow-desktop-write-finish',
    'allow-desktop-write-abort',
    'allow-desktop-release-file',
    'allow-desktop-capture-capability',
    'allow-desktop-list-capture-sources',
    'allow-desktop-capture-source',
    'allow-desktop-capture-primary',
    'allow-desktop-release-capture-sources',
    'allow-desktop-system-status',
    'allow-desktop-subscribe-system-events',
    'allow-desktop-unsubscribe-system-events',
    'allow-desktop-subscribe-exit-requests',
    'allow-desktop-unsubscribe-exit-requests',
    'allow-desktop-resolve-exit-request',
    'core:image:allow-from-bytes',
    'core:resources:allow-close',
    'clipboard-manager:allow-write-image',
];
expectEqual(capability.permissions, expectedPermissions, 'desktop-capability-permissions-not-minimal');
if ('remote' in capability) failures.push('desktop-capability-allows-remote-origin');
expectEqual(config.app?.windows?.[0]?.dragDropEnabled, false, 'desktop-html-drag-drop-not-preserved');
expectEqual(config.bundle?.active, false, 'desktop-bundling-must-remain-disabled-in-poc');
expectEqual(config.bundle?.macOS?.minimumSystemVersion, '11.0', 'desktop-macos-minimum-system-version-invalid');
expectEqual(config.bundle?.windows, {
    allowDowngrades: false,
    nsis: { installMode: 'currentUser' },
}, 'desktop-windows-install-lifecycle-config-invalid');
if (JSON.stringify(config.bundle?.windows?.nsis || {}).includes('installerHooks')) {
    failures.push('desktop-windows-uninstall-hook-forbidden');
}
expectEqual(config.bundle?.icon, [
    'icons/32x32.png',
    'icons/128x128.png',
    'icons/128x128@2x.png',
    'icons/icon.icns',
    'icons/icon.ico',
], 'desktop-icon-source-invalid');
expectEqual(releaseConfig, { bundle: { active: true } }, 'desktop-release-config-must-only-enable-bundling');

const pngIconSpecifications = [
    ['src-tauri/icons/32x32.png', 32],
    ['src-tauri/icons/64x64.png', 64],
    ['src-tauri/icons/128x128.png', 128],
    ['src-tauri/icons/128x128@2x.png', 256],
    ['src-tauri/icons/StoreLogo.png', 50],
    ['src-tauri/icons/Square30x30Logo.png', 30],
    ['src-tauri/icons/Square44x44Logo.png', 44],
    ['src-tauri/icons/Square71x71Logo.png', 71],
    ['src-tauri/icons/Square89x89Logo.png', 89],
    ['src-tauri/icons/Square107x107Logo.png', 107],
    ['src-tauri/icons/Square142x142Logo.png', 142],
    ['src-tauri/icons/Square150x150Logo.png', 150],
    ['src-tauri/icons/Square284x284Logo.png', 284],
    ['src-tauri/icons/Square310x310Logo.png', 310],
    ['src-tauri/icons/icon.png', 512],
];
const [pngIcons, macIcon, windowsIcon] = await Promise.all([
    Promise.all(pngIconSpecifications.map(([repositoryPath]) => (
        readFile(path.join(root, repositoryPath)).catch(() => null)
    ))),
    readFile(path.join(root, 'src-tauri/icons/icon.icns')).catch(() => null),
    readFile(path.join(root, 'src-tauri/icons/icon.ico')).catch(() => null),
]);
const isPngOfSize = (buffer, expectedSize) => (
    buffer
    && buffer.byteLength >= 24
    && buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    && buffer.readUInt32BE(16) === expectedSize
    && buffer.readUInt32BE(20) === expectedSize
);
for (let index = 0; index < pngIconSpecifications.length; index += 1) {
    const [repositoryPath, expectedSize] = pngIconSpecifications[index];
    const pngIcon = pngIcons[index];
    if (!isPngOfSize(pngIcon, expectedSize)) {
        failures.push(`desktop-png-icon-invalid:${repositoryPath}`);
    }
}
const validateMacIcon = (buffer) => {
    if (!buffer
        || buffer.byteLength < 16
        || buffer.subarray(0, 4).toString('ascii') !== 'icns'
        || buffer.readUInt32BE(4) !== buffer.byteLength) return false;
    const expectedPngTypes = new Map([
        ['ic11', 32],
        ['ic12', 64],
        ['ic07', 128],
        ['ic08', 256],
        ['ic09', 512],
        ['ic10', 1024],
    ]);
    const validPngTypes = new Set();
    let hasLegacy16Rgb = false;
    let hasLegacy16Mask = false;
    let offset = 8;
    while (offset < buffer.byteLength) {
        if (offset + 8 > buffer.byteLength) return false;
        const type = buffer.subarray(offset, offset + 4).toString('ascii');
        const length = buffer.readUInt32BE(offset + 4);
        if (length < 8 || offset + length > buffer.byteLength) return false;
        const payload = buffer.subarray(offset + 8, offset + length);
        const expectedSize = expectedPngTypes.get(type);
        if (expectedSize !== undefined) {
            if (validPngTypes.has(type) || !isPngOfSize(payload, expectedSize)) return false;
            validPngTypes.add(type);
        }
        if (type === 'is32') hasLegacy16Rgb = payload.byteLength > 0;
        if (type === 's8mk') hasLegacy16Mask = payload.byteLength === 16 * 16;
        offset += length;
    }
    return offset === buffer.byteLength
        && hasLegacy16Rgb
        && hasLegacy16Mask
        && [...expectedPngTypes.keys()].every((type) => validPngTypes.has(type));
};
if (!validateMacIcon(macIcon)) {
    failures.push('desktop-macos-icon-invalid');
}
const validateWindowsIcon = (buffer) => {
    if (!buffer
        || buffer.byteLength < 22
        || buffer.readUInt16LE(0) !== 0
        || buffer.readUInt16LE(2) !== 1) return false;
    const count = buffer.readUInt16LE(4);
    const directoryEnd = 6 + count * 16;
    if (count < 1 || directoryEnd > buffer.byteLength) return false;
    const sizes = new Set();
    for (let index = 0; index < count; index += 1) {
        const offset = 6 + index * 16;
        const width = buffer[offset] || 256;
        const height = buffer[offset + 1] || 256;
        const bytes = buffer.readUInt32LE(offset + 8);
        const imageOffset = buffer.readUInt32LE(offset + 12);
        if (width !== height
            || bytes < 24
            || imageOffset < directoryEnd
            || imageOffset + bytes > buffer.byteLength
            || !isPngOfSize(buffer.subarray(imageOffset, imageOffset + bytes), width)) return false;
        sizes.add(width);
    }
    return [16, 24, 32, 48, 64, 256].every((size) => sizes.has(size));
};
if (!validateWindowsIcon(windowsIcon)) {
    failures.push('desktop-windows-icon-invalid');
}

const cspRequiredDirectives = [
    "default-src 'self'",
    'connect-src',
    'ipc:',
    'http://ipc.localhost',
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
];
const cspDirectiveIncludes = (policy, directive, source) => policy
    .split(';')
    .map((value) => value.trim().split(/\s+/u))
    .some(([name, ...sources]) => name === directive && sources.includes(source));
const auditCsp = (value, allowedOrigins, id) => {
    const policy = String(value || '');
    for (const required of cspRequiredDirectives) {
        if (!policy.includes(required)) failures.push(`${id}-missing:${required}`);
    }
    if (!cspDirectiveIncludes(policy, 'script-src', "'self'")) failures.push(`${id}-script-self-missing`);
    if (!cspDirectiveIncludes(policy, 'script-src', "'wasm-unsafe-eval'")) failures.push(`${id}-wasm-eval-missing`);
    if (cspDirectiveIncludes(policy, 'script-src', "'unsafe-eval'")) failures.push(`${id}-unsafe-eval-forbidden`);
    const origins = [...policy.matchAll(/(?:https?|wss?):\/\/[a-z0-9.-]+(?::\d+)?/giu)].map(([origin]) => origin);
    if (origins.some((origin) => !allowedOrigins.includes(origin))) failures.push(`${id}-allows-remote-origin`);
};
auditCsp(config.app?.security?.csp, ['http://ipc.localhost', 'http://asset.localhost'], 'desktop-csp');
auditCsp(config.app?.security?.devCsp, [
    'http://ipc.localhost',
    'http://asset.localhost',
    'http://localhost:1420',
    'ws://localhost:1420',
], 'desktop-dev-csp');
if (config.app?.withGlobalTauri === true) failures.push('desktop-global-tauri-api-enabled');
const quotedValues = (source) => [...source.matchAll(/"([a-z][a-z0-9_-]+)"/gu)].map((match) => match[1]);
const manifestBlock = buildScript.match(/commands\(&\[(?<body>[\s\S]*?)\]\)/u)?.groups?.body || '';
const handlerBlock = rustSource.match(/generate_handler!\[(?<body>[\s\S]*?)\]\)/u)?.groups?.body || '';
expectEqual(quotedValues(manifestBlock), expectedCommands, 'desktop-command-permission-manifest-missing');
expectEqual(
    [...handlerBlock.matchAll(/(?:^|[\s,])(?:[a-z_]+::)?(desktop_[a-z_]+)/gu)].map((match) => match[1]),
    expectedCommands,
    'desktop-command-handler-missing',
);
if (!localeSource.includes('fn desktop_set_locale(')
    || !localeSource.includes('.set_for_owner(')
    || !localeSource.includes('if owner != "main"')) failures.push('desktop-locale-boundary-missing');
for (const command of [
    'desktop_pick_files',
    'desktop_read_file',
    'desktop_choose_save_file',
    'desktop_write_file',
    'desktop_write_begin',
    'desktop_write_chunk',
    'desktop_write_finish',
    'desktop_write_abort',
    'desktop_release_file',
]) {
    if (!new RegExp(`#\\[tauri::command\\][\\s\\S]{0,120}fn ${command}\\b`, 'u').test(nativeFileSource)) {
        failures.push(`desktop-native-command-missing:${command}`);
    }
}
for (const command of [
    'desktop_capture_capability',
    'desktop_list_capture_sources',
    'desktop_capture_source',
    'desktop_capture_primary',
    'desktop_release_capture_sources',
]) {
    if (!new RegExp(`#\\[tauri::command\\][\\s\\S]{0,160}fn ${command}\\b`, 'u').test(captureSource)) {
        failures.push(`desktop-capture-command-missing:${command}`);
    }
}
for (const command of [
    'desktop_system_status',
    'desktop_subscribe_system_events',
    'desktop_unsubscribe_system_events',
]) {
    if (!new RegExp(`#\\[tauri::command\\][\\s\\S]{0,160}fn ${command}\\b`, 'u').test(systemSource)) {
        failures.push(`desktop-system-command-missing:${command}`);
    }
}
if (!/#\[tauri::command\][\s\S]{0,160}fn desktop_state_status\b/u.test(desktopStateSource)) {
    failures.push('desktop-state-command-missing:desktop_state_status');
}
for (const command of ['desktop_subscribe_exit_requests', 'desktop_unsubscribe_exit_requests', 'desktop_resolve_exit_request']) {
    if (!new RegExp(`#\\[tauri::command\\][\\s\\S]{0,160}fn ${command}\\b`, 'u').test(exitSource)) {
        failures.push(`desktop-exit-command-missing:${command}`);
    }
}
for (const required of ['api.prevent_close()', 'api.prevent_exit()', 'take_approval()', 'desktop_exit::request_exit']) {
    if (!rustSource.includes(required)) failures.push(`desktop-exit-guard-missing:${required}`);
}
for (const pluginInit of ['tauri_plugin_dialog::init()', 'tauri_plugin_clipboard_manager::init()']) {
    if (!rustSource.includes(pluginInit)) failures.push(`desktop-plugin-init-missing:${pluginInit}`);
}
if (rustSource.indexOf('tauri_plugin_single_instance::init(') > rustSource.indexOf('tauri_plugin_dialog::init()')) {
    failures.push('desktop-single-instance-plugin-not-first');
}
for (const pluginInit of [
    'tauri_plugin_single_instance::init(',
    'tauri_plugin_global_shortcut::Builder::new().build()',
]) {
    if (!rustSource.includes(pluginInit)) failures.push(`desktop-plugin-init-missing:${pluginInit}`);
}
for (const forbidden of [
    'tauri-plugin-fs',
    'tauri-plugin-updater',
    'dialog:default',
    'clipboard-manager:default',
    'global-shortcut:default',
    'global-shortcut:allow-',
    'core:event:',
    'core:window:',
    'menu:default',
]) {
    if (cargoToml.includes(forbidden) || capability.permissions.includes(forbidden)) {
        failures.push(`desktop-overbroad-native-access:${forbidden}`);
    }
}
const pickedFileBlock = nativeFileSource.match(/struct PickedFile \{(?<body>[\s\S]*?)\n\}/u)?.groups?.body || '';
if (!pickedFileBlock || /\bpath\b/u.test(pickedFileBlock)) failures.push('desktop-picker-response-exposes-path');
const captureSourceBlock = captureSource.match(/struct CaptureSource \{(?<body>[\s\S]*?)\n\}/u)?.groups?.body || '';
if (!captureSourceBlock || /native_id|\bpid\b|app_name|\bpath\b/u.test(captureSourceBlock)) {
    failures.push('desktop-capture-response-exposes-native-detail');
}
const captureCapabilityBlock = captureSource.match(/struct CaptureCapability \{(?<body>[\s\S]*?)\n\}/u)?.groups?.body || '';
if (!captureCapabilityBlock || /environment|display|session|hostname|\bpath\b/u.test(captureCapabilityBlock)) {
    failures.push('desktop-capture-capability-exposes-native-detail');
}
const desktopStateStatusBlock = desktopStateSource.match(/struct DesktopStateStatus \{(?<body>[\s\S]*?)\n\}/u)?.groups?.body || '';
if (!desktopStateStatusBlock || /environment|hostname|\bpath\b|last_seen_app_version|error/u.test(desktopStateStatusBlock)) {
    failures.push('desktop-state-response-exposes-storage-detail');
}
for (const required of [
    'const MARKER_FILE_NAME: &str = "desktop-state-v1.json";',
    'const MAX_MARKER_BYTES: u64 = 1024;',
    'deny_unknown_fields',
    'persist_noclobber(path)',
    'temporary.persist(path)',
    'fn reconcile_marker(',
    'fn desktop_state_status(',
]) {
    if (!desktopStateSource.includes(required)) failures.push(`desktop-state-boundary-missing:${required}`);
}
if (/remove_(?:file|dir|dir_all)/u.test(desktopStateSource)) {
    failures.push('desktop-state-data-deletion-forbidden');
}
for (const required of [
    'const MAX_MONITORS: usize = 16;',
    'const MAX_WINDOWS: usize = 128;',
    'const MAX_CAPTURE_PIXELS: u64 = 7_680 * 4_320;',
    'const MAX_CAPTURE_BYTES: usize = 48 * 1024 * 1024;',
    'operation_active: AtomicBool,',
    'compare_exchange(false, true, Ordering::Acquire, Ordering::Relaxed)',
    'desktop-capture-busy',
    'desktop-capture-system-permission-required',
    'desktop-capture-wayland-portal-required',
    'CGRequestScreenCaptureAccess',
    'fn desktop_capture_capability()',
    'Response::new(bytes)',
]) {
    if (!captureSource.includes(required)) failures.push(`desktop-capture-boundary-missing:${required}`);
}
if (/println!|dbg!|\.emit\s*\(/u.test(systemSource)
    || /(_args|_cwd)[\s\S]{0,80}(?:println|emit|send)/u.test(rustSource)) {
    failures.push('desktop-system-sensitive-data-forwarded');
}
for (const dependency of [
    'getrandom = "=0.3.4"',
    'libc = "=0.2.191"',
    'open = { version = "=5.4.5", features = ["shellexecute-on-windows"] }',
    'serde = { version = "=1.0.229", features = ["derive"] }',
    'serde_json = "=1.0.154"',
    'tauri = { version = "=2.12.7", features = ["image-png", "tray-icon"] }',
    'tauri-build = { version = "=2.7.6", features = [] }',
    'tauri-plugin-clipboard-manager = "=2.5.0"',
    'tauri-plugin-dialog = "=2.8.4"',
    'tauri-plugin-global-shortcut = "=2.4.1"',
    'tauri-plugin-single-instance = "=2.5.5"',
    'tauri-plugin-wdio-webdriver = { version = "=1.5.1", optional = true }',
    'tempfile = "=3.27.0"',
    'xcap = { version = "=0.9.11", default-features = false }',
    'objc2-screen-capture-kit = { version = "=0.3.2", optional = true, default-features = false, features = ["std", "SCShareableContent", "SCStream", "SCScreenshotManager", "block2", "objc2-core-foundation", "objc2-core-graphics"] }',
    'block2 = { version = "=0.6.2", optional = true }',
    'objc2 = { version = "=0.6.5", optional = true }',
    'objc2-foundation = { version = "=0.3.2", optional = true, default-features = false, features = ["std", "NSArray", "NSError"] }',
    'objc2-core-foundation = { version = "=0.3.2", optional = true }',
    'objc2-core-graphics = { version = "=0.3.2", default-features = false, features = ["CGWindow", "CGBitmapContext", "CGContext", "CGColorSpace", "CGImage"] }',
]) {
    if (!cargoToml.includes(dependency)) failures.push(`desktop-rust-version-not-pinned:${dependency.split(' ')[0]}`);
}
const parseSemverTuple = (version) => String(version || '').split('.').slice(0, 3).map((part) => Number.parseInt(part, 10) || 0);
const isSemverAtLeast = (actual, minimum) => {
    const a = parseSemverTuple(actual);
    const b = parseSemverTuple(minimum);
    for (let i = 0; i < 3; i += 1) {
        if (a[i] !== b[i]) return a[i] > b[i];
    }
    return true;
};
for (const [crateName, minVersion] of [
    ['tokio', '1.53.3'],
    ['async-executor', '1.14.1'],
    ['clipboard-win', '5.4.3'],
]) {
    const matches = [...cargoLock.matchAll(new RegExp(`\\[\\[package\\]\\]\\s*\\nname = "${crateName}"\\s*\\nversion = "([^"]+)"`, 'gu'))];
    if (!matches.length || matches.some((match) => !isSemverAtLeast(match[1], minVersion))) {
        failures.push(`desktop-cargo-lock-security-floor:${crateName}>=${minVersion}`);
    }
}
for (const testDriverBoundary of [
    'default = []',
    'desktop-test-driver = ["dep:tauri-plugin-wdio-webdriver"]',
]) {
    if (!cargoToml.includes(testDriverBoundary)) failures.push(`desktop-test-driver-boundary-missing:${testDriverBoundary}`);
}
if (!/#\[cfg\(feature = "desktop-test-driver"\)\][\s\S]{0,700}tauri_plugin_wdio_webdriver::init\(\)/u.test(rustSource)) {
    failures.push('desktop-test-driver-registration-not-feature-gated');
}
for (const marker of ['SCREENHELLO_TEST_DRIVER_RUN', 'SCREENHELLO_RUNNER_ONLY_TEST_BINARY']) {
    if (!rustSource.includes(marker)) failures.push(`desktop-driver-runtime-gate-missing:${marker}`);
}
if (!buildScript.includes('CARGO_FEATURE_DESKTOP_TEST_DRIVER') || !buildScript.includes('SCREENHELLO_TEST_DRIVER_BUILD')) {
    failures.push('desktop-driver-build-gate-missing');
}
expectEqual(packageJson.scripts?.['desktop:build:test-driver'], 'node scripts/build-desktop-test-driver.mjs', 'desktop-test-build-entry-invalid');
for (const releaseSetting of [
    'codegen-units = 1',
    'lto = true',
    'opt-level = "s"',
    'panic = "abort"',
    'strip = true',
]) {
    if (!cargoToml.includes(releaseSetting)) failures.push(`desktop-release-profile-missing:${releaseSetting}`);
}

const listFiles = async (directory) => {
    const absolute = path.join(root, directory);
    const entries = await readdir(absolute, { withFileTypes: true }).catch(() => []);
    const files = [];
    for (const entry of entries) {
        const child = path.join(directory, entry.name);
        if (entry.isDirectory()) files.push(...await listFiles(child));
        else files.push(child);
    }
    return files;
};

const scanBuild = async (directory, forbidden, id) => {
    const files = await listFiles(directory);
    if (!files.length) return { files: 0, bytes: 0 };
    let bytes = 0;
    for (const file of files) {
        const buffer = await readFile(path.join(root, file));
        bytes += buffer.byteLength;
        if (/\.(?:html|js|css|json|webmanifest)$/u.test(file)) {
            const content = buffer.toString('utf8');
            if (forbidden.some((pattern) => pattern.test(content) || pattern.test(file))) {
                failures.push(`${id}:${file}`);
            }
        }
    }
    return { files: files.length, bytes };
};

const web = await scanBuild('dist', [
    /desktop_environment/u,
    /desktop_pick_files/u,
    /desktop_capture_primary/u,
    /desktop_subscribe_system_events/u,
    /desktop_subscribe_exit_requests/u,
    /plugin:clipboard-manager/u,
    /__TAURI_INTERNALS__/u,
    // Hostname literals alone are also used by the shared privacy monitor to
    // classify local traffic. Actual native commands/bridge globals stay banned.
], 'web-build-contains-desktop-runtime');
const desktop = await scanBuild('dist-desktop', [/manifest\.webmanifest/u, /registerSW/u, /serviceWorker\.register/u], 'desktop-build-contains-pwa-runtime');
const desktopFiles = await listFiles('dist-desktop');
for (const file of desktopFiles) {
    if (/\/bg-(?:image|thumb)-u\d+[^/]*\.webp$/u.test(file.replaceAll('\\', '/'))) {
        failures.push(`desktop-build-contains-unverified-background:${file}`);
    }
}
if (!web.files) failures.push('web-build-missing');
if (!desktop.files) failures.push('desktop-build-missing');

console.log(JSON.stringify({
    tauri: {
        api: '2.12.5',
        cli: '2.12.6',
        rust: '2.12.7',
        build: '2.7.6',
        dialog: '2.8.4',
        clipboard: '2.5.0',
        globalShortcut: '2.4.1',
        singleInstance: '2.5.5',
        xcap: '0.9.11',
    },
    capability: capability.identifier,
    permissions: capability.permissions,
    web,
    desktop,
    failures,
}, null, 2));

if (failures.length) process.exitCode = 1;
