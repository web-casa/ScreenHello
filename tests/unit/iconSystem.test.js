import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Icon from '../../src/components/Icon';

describe('zero-dependency local Icon system', () => {
    it('exports every expected icon including Redact and renders valid inline SVGs', () => {
        const requiredKeys = [
            'Camera', 'Check', 'Square', 'SquareFill', 'Circle', 'Slash',
            'MoveDownLeft', 'Pencil', 'Smile', 'Undo', 'Redo', 'Undo2', 'Redo2',
            'Collapse', 'Upload', 'Eye', 'EyeOff', 'Reload',
            'ChevronRight', 'ChevronDown', 'ChevronUp', 'ChevronLeft',
            'RotateCcw', 'ZoomIn', 'ZoomOut', 'Hand', 'Crop',
            'FlipHorizontal2', 'FlipVertical2', 'Sunset', 'Box', 'LayoutGrid',
            'ImagePlus', 'Type', 'CodeXml', 'ClipboardPaste', 'ImagePlay',
            'Maximize', 'ListCollapse', 'ArrowUpRight', 'ArrowDownRight',
            'Download', 'ImageDown', 'Copy', 'Settings2', 'Pipette', 'Trash2',
            'Sun', 'Moon', 'Magnifier', 'MessageCirclePlus',
            'Blur', 'Mosaic', 'Redact', 'Spotlight',
        ];

        for (const key of requiredKeys) {
            const Comp = Icon[key];
            expect(typeof Comp, `Icon.${key} must be a component`).toBe('function');
            const markup = renderToStaticMarkup(createElement(Comp, { size: 16, 'aria-hidden': true }));
            expect(markup).toContain('<svg');
            expect(markup).toContain('viewBox="0 0 24 24"');
            expect(markup).toContain('width:16px');
            expect(markup).not.toMatch(/clipPath|id="/);
        }
    });

    it('preserves size dimensions when callers pass custom style props', () => {
        const markup = renderToStaticMarkup(createElement(Icon.Redact, {
            size: 18,
            style: { opacity: 0.5 },
        }));
        expect(markup).toContain('width:18px');
        expect(markup).toContain('height:18px');
        expect(markup).toContain('opacity:0.5');
    });

    it('no longer depends on mage-icons-react or local pnpm patches', async () => {
        const pkg = JSON.parse(await readFile(resolve('package.json'), 'utf8'));
        const workspace = await readFile(resolve('pnpm-workspace.yaml'), 'utf8');
        expect(pkg.devDependencies?.['mage-icons-react']).toBeUndefined();
        expect(pkg.dependencies?.['mage-icons-react']).toBeUndefined();
        expect(workspace).not.toContain('mage-icons-react');
        expect(workspace).not.toContain('patchedDependencies');
    });
});
