import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../../.github/workflows/macos-x64-dmg.yml', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const expression = '$' + '{{';

const jobSection = (source, name, nextName) => {
    const start = source.indexOf(`\n  ${name}:\n`);
    expect(start).toBeGreaterThan(-1);
    const end = nextName ? source.indexOf(`\n  ${nextName}:\n`, start + 1) : source.length;
    expect(end).toBeGreaterThan(start);
    return source.slice(start, end);
};

describe('macOS x64 DMG workflow and local scripts', () => {
    it('gates public repository DMG builds behind explicit dispatch confirmation or the dedicated branch', () => {
        expect(workflow).toContain('workflow_dispatch:');
        expect(workflow).toContain("inputs.confirm == 'build-macos-x64-dmg'");
        expect(workflow).toContain("github.repository_id == '1353846676'");
        expect(workflow).toContain("github.ref == 'refs/heads/build/macos-x64-dmg'");
        expect(workflow).toContain('branches: [build/macos-x64-dmg]');
        expect(workflow).toContain('permissions:\n  contents: read');
        expect(workflow).not.toMatch(/^\s{2}(?:pull_request|pull_request_target|schedule|workflow_run):/mu);
        expect(workflow).not.toMatch(/runs-on:\s*[^\n]*-latest/iu);
    });

    it('isolates credential-free preflight checks from the signing job', () => {
        const preflight = jobSection(workflow, 'preflight', 'build');
        const build = jobSection(workflow, 'build');

        expect(preflight).not.toContain('secrets.');
        expect(preflight).toContain('runs-on: macos-15-intel');
        expect(preflight).toContain('cargo test --manifest-path src-tauri/Cargo.toml --locked --target "$RUST_TARGET"');
        expect(build).toContain('needs: preflight');
        expect(build).toContain('runs-on: macos-15-intel');
        for (const secret of [
            'MACOS_CERTIFICATE_P12_BASE64',
            'APPLE_ID',
            'APPLE_APP_SPECIFIC_PASSWORD',
            'APPLE_TEAM_ID',
        ]) expect(build).toContain(`${expression} secrets.${secret} }}`);
    });

    it('pins x86_64 architecture, macOS 11.0 deployment target, verification, and safe keychain cleanup', () => {
        expect(workflow).toContain('RUST_TARGET: x86_64-apple-darwin');
        expect(workflow).toContain('MACOS_EXPECTED_ARCH: x86_64');
        expect(workflow).toContain("MACOSX_DEPLOYMENT_TARGET: '11.0'");
        expect(workflow).toContain('ARTIFACT_DIR: artifacts/macos-x64');
        expect(workflow).toContain('test "$(uname -m)" = "$MACOS_EXPECTED_ARCH"');
        expect(workflow).toContain('rustup target add "$RUST_TARGET"');
        expect(workflow).toContain('--target "$RUST_TARGET" --bundles dmg --config src-tauri/tauri.phase9.conf.json -- --locked');
        expect(workflow).toContain('test "$(lipo -archs "$binary")" = "$MACOS_EXPECTED_ARCH"');
        expect(workflow).toContain('test "$(plutil -extract LSMinimumSystemVersion raw -o - "$info_plist")" = "$MACOSX_DEPLOYMENT_TARGET"');
        expect(workflow).toContain('codesign --verify --deep --strict --verbose=2 "$app"');
        expect(workflow).toContain('xcrun notarytool submit "$dmg"');
        expect(workflow).toContain('xcrun stapler staple "$dmg"');
        expect(workflow).toContain('spctl --assess --type open --context context:primary-signature --verbose=2 "$dmg"');
        expect(workflow).toContain('if [ -n "${SCREENHELLO_SIGNING_KEYCHAIN:-}" ] && [ -e "$SCREENHELLO_SIGNING_KEYCHAIN" ]; then');
        expect(workflow).toContain('name: ScreenHello-macos-x64-');
    });

    it('provides local macOS x86_64 and universal development scripts without altering existing PoC scripts', () => {
        expect(packageJson.scripts['desktop:check:macos-x64']).toBe(
            'cargo check --manifest-path src-tauri/Cargo.toml --locked --target x86_64-apple-darwin',
        );
        expect(packageJson.scripts['desktop:test:rust:macos-x64']).toBe(
            'cargo test --manifest-path src-tauri/Cargo.toml --locked --target x86_64-apple-darwin',
        );
        expect(packageJson.scripts['desktop:build:macos-x64']).toBe(
            'cross-env MACOSX_DEPLOYMENT_TARGET=11.0 tauri build --no-bundle --ci --target x86_64-apple-darwin -- --locked',
        );
        expect(packageJson.scripts['desktop:bundle:macos-x64']).toBe(
            'cross-env MACOSX_DEPLOYMENT_TARGET=11.0 tauri build --ci --target x86_64-apple-darwin --bundles dmg --no-sign --config src-tauri/tauri.phase9.conf.json -- --locked',
        );
        expect(packageJson.scripts['desktop:bundle:macos-universal']).toBe(
            'cross-env MACOSX_DEPLOYMENT_TARGET=11.0 tauri build --ci --target universal-apple-darwin --bundles dmg --no-sign --config src-tauri/tauri.phase9.conf.json -- --locked',
        );
    });
});
