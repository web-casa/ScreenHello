import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { hasOpenOverlay } from '../../src/utils/domEvents.js';
import { setDesktopTheme } from '../../src/desktop/desktopBridge.js';

const createNode = ({ display = '', visibility = '', hidden = false, ariaHidden = null } = {}) => ({
    hidden,
    style: { display, visibility },
    getAttribute: (name) => (name === 'aria-hidden' ? ariaHidden : null),
});

describe('cross-platform overlay & desktop guards', () => {
    it('detects visible Ant Design modals, drawers, and ARIA dialogs', () => {
        const makeRoot = (matchesBySelector) => ({
            querySelectorAll: (selector) => matchesBySelector[selector] || [],
        });

        expect(hasOpenOverlay(makeRoot({}))).toBe(false);
        expect(hasOpenOverlay(makeRoot({ '.ant-modal-wrap': [createNode({ display: 'none' })] }))).toBe(false);
        expect(hasOpenOverlay(makeRoot({ '.ant-modal-wrap': [createNode({ ariaHidden: 'true' })] }))).toBe(false);
        expect(hasOpenOverlay(makeRoot({ '.ant-modal-wrap': [createNode()] }))).toBe(true);
        expect(hasOpenOverlay(makeRoot({ '.ant-drawer-open': [createNode()] }))).toBe(true);
        expect(hasOpenOverlay(makeRoot({ '[role="dialog"][aria-modal="true"]': [createNode()] }))).toBe(true);
        expect(hasOpenOverlay(makeRoot({ '[role="alertdialog"][aria-modal="true"]': [createNode()] }))).toBe(true);
    });

    it('guards both usePaste and useKeyboardShortcuts with hasOpenOverlay', () => {
        const pasteSource = readFileSync(new URL('../../src/hooks/usePaste.js', import.meta.url), 'utf8');
        const shortcutsSource = readFileSync(new URL('../../src/hooks/useKeyboardShortcuts.js', import.meta.url), 'utf8');
        expect(pasteSource).toContain('hasOpenOverlay()');
        expect(pasteSource).toContain('isEditableTarget(e.target)');
        expect(shortcutsSource).toContain('hasOpenOverlay()');
        expect(shortcutsSource).toContain('isEditableTarget(event.target)');
    });

    it('removes sticky native HTML title tooltip from Init large drop-zone button', () => {
        const initSource = readFileSync(new URL('../../src/components/init/Init.jsx', import.meta.url), 'utf8');
        expect(initSource).toContain('aria-label={t("点击或拖拽图片到这里")}');
        expect(initSource).not.toContain('title={t("点击或拖拽图片到这里")}');
    });

    it('validates setDesktopTheme values and increments monotonic sequence numbers', async () => {
        const calls = [];
        const invoke = vi.fn(async (cmd, payload) => {
            calls.push([cmd, payload]);
        });
        await setDesktopTheme('dark', invoke, { epoch: 'qa-epoch' });
        await setDesktopTheme('light', invoke, { epoch: 'qa-epoch' });
        await expect(setDesktopTheme('sepia', invoke)).rejects.toThrow('desktop-theme-invalid');
        expect(calls).toHaveLength(2);
        expect(calls[0][0]).toBe('desktop_set_theme');
        expect(calls[0][1].theme).toBe('dark');
        expect(calls[1][1].theme).toBe('light');
        expect(calls[1][1].sequence).toBeGreaterThan(calls[0][1].sequence);
    });

    it('embeds PerMonitorV2 Windows DPI manifest in build.rs for WACK compliance', () => {
        const buildRs = readFileSync(new URL('../../src-tauri/build.rs', import.meta.url), 'utf8');
        expect(buildRs).toContain('WindowsAttributes::new().app_manifest(');
        expect(buildRs).toContain('PerMonitorV2');
        expect(buildRs).toContain('"desktop_set_theme"');
    });
});
