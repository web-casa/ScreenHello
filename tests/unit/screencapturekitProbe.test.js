import { describe, expect, it, vi } from 'vitest';
import { spawnSync } from 'node:child_process';
import {
    parseProbeRun,
    probeCompileArguments,
    resolveDeveloperToolsVersion,
    validateProbeCapture,
} from '../../scripts/screencapturekit-probe.mjs';

const result = { status: 'passed', backend: 'screencapturekit', width: 3840, height: 2160, imageBytesPersisted: false };
describe('ScreenCaptureKit probe boundary', () => {
    it.each(['arm64', 'x86_64'])('compiles %s for the screenshot API baseline', (arch) => {
        const args = probeCompileArguments(arch, '/tmp/output with spaces');
        expect(args).toContain(`${arch}-apple-macos14.0`);
        expect(args.at(-1)).toBe('/tmp/output with spaces');
        expect(args).not.toContain('--capture-main-display');
    });
    it('records permission denial and timeout without leaking native error output', () => {
        expect(parseProbeRun({ status: 2, stdout: '{"status":"system-permission-required"}' })).toEqual({ status: 'system-permission-required' });
        expect(parseProbeRun({ error: { code: 'ETIMEDOUT' }, stdout: 'private' })).toEqual({ status: 'timed-out' });
        expect(parseProbeRun({ status: 2, stdout: '{"status":"capture-failed","path":"private"}' })).toEqual({ status: 'process-failed' });
        expect(parseProbeRun({ status: 0, stdout: JSON.stringify(result) })).toEqual(result);
        expect(parseProbeRun({ status: 0, stdout: '{}' })).toEqual({ status: 'invalid-response' });
    });
    it('rejects unsupported architectures', () => {
        expect(() => probeCompileArguments('amd64', '/tmp/output')).toThrow('sck-probe-architecture-invalid');
    });
    it('accepts only bounded dimensions and no persisted image payload', () => {
        expect(validateProbeCapture(result)).toEqual(result);
        for (const value of [null, {}, { ...result, width: 0 }, { ...result, height: -1 },
            { ...result, width: 7681, height: 4320 }, { ...result, width: 1.2 },
            { ...result, imageBytesPersisted: true }, { ...result, title: 'private' }, { ...result, status: 'failed' }]) {
            expect(() => validateProbeCapture(value)).toThrow('sck-probe-capture-invalid');
        }
    });
    it('prefers full Xcode version output when xcodebuild succeeds', () => {
        const exec = vi.fn((command) => {
            if (command === 'xcodebuild') {
                return { status: 0, stdout: 'Xcode 16.2\nBuild version 16C5032a\n', stderr: '' };
            }
            throw new Error(`unexpected-command:${command}`);
        });
        expect(resolveDeveloperToolsVersion(exec)).toBe('Xcode 16.2\nBuild version 16C5032a');
        expect(exec).toHaveBeenCalledTimes(1);
    });
    it('falls back to Apple Command Line Tools receipt or swiftc when full Xcode is absent', () => {
        const cltReceiptExec = (command) => {
            if (command === 'xcodebuild') {
                return {
                    status: 1,
                    stdout: '',
                    stderr: "xcode-select: error: tool 'xcodebuild' requires Xcode",
                };
            }
            if (command === 'pkgutil') {
                return {
                    status: 0,
                    stdout: [
                        'package-id: com.apple.pkg.CLTools_Executables',
                        'version: 16.2.0.0.1.1733547573',
                        'volume: /',
                        'location: /Library/Developer/CommandLineTools',
                    ].join('\n'),
                    stderr: '',
                };
            }
            throw new Error(`unexpected-command:${command}`);
        };
        expect(resolveDeveloperToolsVersion(cltReceiptExec)).toBe('Command Line Tools 16.2.0.0.1.1733547573');

        const swiftFallbackExec = (command) => {
            if (command === 'xcodebuild' || command === 'pkgutil') {
                return { status: 1, stdout: '', stderr: 'not-installed' };
            }
            if (command === 'xcrun') {
                return {
                    status: 0,
                    stdout: 'Apple Swift version 6.0.3 (swiftlang-6.0.3.1.10 clang-1600.0.30.1)\nTarget: x86_64-apple-macosx14.0\n',
                    stderr: '',
                };
            }
            throw new Error(`unexpected-command:${command}`);
        };
        expect(resolveDeveloperToolsVersion(swiftFallbackExec)).toBe(
            'Command Line Tools (Apple Swift version 6.0.3 (swiftlang-6.0.3.1.10 clang-1600.0.30.1))',
        );
    });
    it('fails closed when neither Xcode nor Command Line Tools are available', () => {
        const stderrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const failingExec = () => ({ status: 1, stdout: '', stderr: 'missing developer tools' });
            expect(() => resolveDeveloperToolsVersion(failingExec)).toThrow('sck-probe-command-failed:xcodebuild');
        } finally {
            stderrSpy.mockRestore();
        }
    });
    it.skipIf(process.platform === 'darwin')('fails closed on a non-macOS host', () => {
        const processResult = spawnSync(process.execPath, ['scripts/screencapturekit-probe.mjs', '--output', '/tmp/should-not-create-sck-output'], { encoding: 'utf8' });
        expect(processResult.status).toBe(1);
        expect(processResult.stderr).toContain('sck-probe-native-macos-required');
    });
});
