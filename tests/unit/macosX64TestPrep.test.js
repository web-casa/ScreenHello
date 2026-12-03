import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const scriptPath = fileURLToPath(new URL('../../scripts/verify-macos-x64-vm-bundle.sh', import.meta.url));
const script = readFileSync(scriptPath, 'utf8');
const guide = readFileSync(new URL('../../DOCS/macos-x64-test-guide.md', import.meta.url), 'utf8');

describe('macOS x86-64 VM test preparation', () => {
    it('ships an executable zero-dependency Bash 3.2-compatible bundle verification script', () => {
        if (process.platform === 'win32') {
            // Windows NTFS statSync().mode does not expose POSIX execute bits on .sh files;
            // verify the tracked Git index mode when running inside a Git checkout.
            if (existsSync(path.join(repoRoot, '.git'))) {
                const indexEntry = execFileSync(
                    'git',
                    ['ls-files', '--stage', '--', 'scripts/verify-macos-x64-vm-bundle.sh'],
                    { cwd: repoRoot, encoding: 'utf8' },
                ).trim();
                expect(indexEntry.startsWith('100755 ')).toBe(true);
            }
        } else {
            const mode = statSync(scriptPath).mode;
            expect(mode & 0o111).toBeGreaterThan(0);
        }

        // Compatible with macOS default Bash 3.2 and free of Node/Rust/Python dependencies.
        for (const forbidden of [
            'declare -A',
            'mapfile',
            'readarray',
            'sha256sum',
            'python3',
            'node ',
            'pnpm ',
            'cargo ',
        ]) expect(script).not.toContain(forbidden);

        for (const required of [
            'sysctl.proc_translated',
            'LSMinimumSystemVersion',
            'EXPECTED_MIN_SYSTEM_VERSION="11.0"',
            'EXPECTED_ARCH="x86_64"',
            'lipo -archs',
            'codesign --verify --deep --strict',
            'xcrun stapler validate',
            'spctl --assess',
            '--allow-unsigned',
            'Refusing to write report to a symlink path',
        ]) expect(script).toContain(required);
    });

    it('prints CLI usage cleanly and fails closed on non-macOS hosts', () => {
        const help = execFileSync('bash', [scriptPath, '--help'], { encoding: 'utf8' });
        expect(help).toContain('verify-macos-x64-vm-bundle.sh');
        expect(help).toContain('--allow-unsigned');

        if (process.platform !== 'darwin') {
            expect(() => execFileSync('bash', [scriptPath, '--target', '/nonexistent.dmg'], {
                encoding: 'utf8',
                stdio: 'pipe',
            })).toThrow(/must run on macOS/u);
        }
    });

    it('documents the PVE macOS 14 VM DMG verification flow and acceptance checklist', () => {
        expect(guide).toContain('verify-macos-x64-vm-bundle.sh');
        expect(guide).toContain('build/macos-x64-dmg');
        expect(guide).toContain('build-macos-x64-dmg');
        expect(guide).toContain('LSMinimumSystemVersion');
        for (const id of ['X64-01', 'X64-02', 'X64-03', 'X64-04', 'X64-05', 'X64-06', 'X64-07', 'X64-08', 'X64-09']) {
            expect(guide).toContain(id);
        }
    });
});
