import { describe, expect, it } from 'vitest';
import {
    buildStripePatternUrl,
    convertPrivacyEffect,
    DEFAULT_EFFECTS,
    normalizeEffect,
    PRIVACY_PRESETS,
    shapeNeedsBaseSnapshot,
    SPOTLIGHT_PRESETS,
} from '../../src/utils/shape/regionEffect';
import { normalizeShape, SHAPE_TYPES } from '../../src/utils/projectDocument';
import { ScreenHelloRuntime } from '../../src/stores';

describe('local privacy redaction enhancements', () => {
    it('registers redact in SHAPE_TYPES and normalizes all effect bounds safely', () => {
        expect(SHAPE_TYPES).toContain('redact');

        expect(normalizeEffect('redact', { style: 'unknown', color: 'bad', strength: 999, cornerRadius: -5 }))
            .toEqual({
                style: 'solid',
                color: DEFAULT_EFFECTS.redact.color,
                strength: 40,
                cornerRadius: 0,
            });

        expect(normalizeEffect('redact', { style: 'stripe', color: '#1e293b', strength: 20, cornerRadius: 12 }))
            .toEqual({
                style: 'stripe',
                color: '#1e293b',
                strength: 20,
                cornerRadius: 12,
            });

        expect(normalizeEffect('blur', { strength: 0, cornerRadius: 1500 }))
            .toEqual({ strength: 1, cornerRadius: 1000 });

        expect(normalizeEffect('mosaic', { blockSize: 2, cornerRadius: 10 }))
            .toEqual({ blockSize: 4, cornerRadius: 10 });

        expect(normalizeEffect('spotlight', { overlayColor: '#0f172a', opacity: 1.5, cornerRadius: 12 }))
            .toEqual({ overlayColor: '#0f172a', opacity: 1, cornerRadius: 12 });

        // Reject 5/7-digit malformed HEX colors and unknown effect types
        expect(normalizeEffect('redact', { color: '#12345' }).color).toBe(DEFAULT_EFFECTS.redact.color);
        expect(normalizeEffect('redact', { color: '#1234567' }).color).toBe(DEFAULT_EFFECTS.redact.color);
        expect(normalizeEffect('unknown-future-type', { arbitrary: 'dirty' })).toEqual({});
    });

    it('only requests base snapshots for blur, mosaic, magnifier, and frosted redact', () => {
        expect(shapeNeedsBaseSnapshot({ type: 'blur' })).toBe(true);
        expect(shapeNeedsBaseSnapshot({ type: 'mosaic' })).toBe(true);
        expect(shapeNeedsBaseSnapshot({ type: 'Magnifier' })).toBe(true);
        expect(shapeNeedsBaseSnapshot({ type: 'redact', effect: { style: 'frosted' } })).toBe(true);
        expect(shapeNeedsBaseSnapshot({ type: 'redact', effect: { style: 'solid' } })).toBe(false);
        expect(shapeNeedsBaseSnapshot({ type: 'redact', effect: { style: 'stripe' } })).toBe(false);
        expect(shapeNeedsBaseSnapshot({ type: 'spotlight' })).toBe(false);
    });

    it('converts between blur, mosaic, and redact losslessly while preserving geometry', () => {
        const original = {
            id: 'mask-1',
            type: 'blur',
            x: 120,
            y: 80,
            width: 240,
            height: 44,
            rotation: 15,
            effect: { strength: 18, cornerRadius: 12 },
        };

        const asRedact = convertPrivacyEffect(original, 'redact', { style: 'stripe', color: '#1e293b' });
        expect(asRedact).toMatchObject({
            id: 'mask-1',
            type: 'redact',
            x: 120,
            y: 80,
            width: 240,
            height: 44,
            rotation: 15,
            effect: { style: 'stripe', color: '#1e293b', cornerRadius: 12 },
        });

        const asMosaic = convertPrivacyEffect(asRedact, 'mosaic');
        expect(asMosaic).toMatchObject({
            id: 'mask-1',
            type: 'mosaic',
            x: 120,
            y: 80,
            width: 240,
            height: 44,
            rotation: 15,
            effect: { blockSize: 12, cornerRadius: 12 },
        });

        expect(convertPrivacyEffect({ id: 'spot-1', type: 'spotlight' }, 'redact')).toBeNull();
    });

    it('generates deterministic, local SVG stripe data URIs with opaque RGB fills', () => {
        const darkStripe = buildStripePatternUrl('#111827');
        const lightStripe = buildStripePatternUrl('#f8fafc');
        const alphaStripped = buildStripePatternUrl('#11182700');
        const malformedFallback = buildStripePatternUrl('#12345');
        expect(darkStripe).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
        expect(lightStripe).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
        expect(darkStripe).not.toBe(lightStripe);
        // 8-digit transparent hex must collapse to opaque 6-digit RGB fill
        expect(alphaStripped).toBe(darkStripe);
        expect(decodeURIComponent(malformedFallback)).toContain('fill="#1e293b"');
        expect(decodeURIComponent(darkStripe)).toContain('rgba(255,255,255,0.16)');
        expect(decodeURIComponent(lightStripe)).toContain('rgba(15,23,42,0.16)');
        expect(decodeURIComponent(darkStripe)).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
    });

    it('supports store selection, mode conversion, undo/redo, and document serialization for redact shapes', () => {
        const stores = new ScreenHelloRuntime();
        try {
            stores.editor.addShape({
                id: 'priv-1',
                type: 'redact',
                x: 40,
                y: 50,
                width: 180,
                height: 36,
                zIndex: 1,
                effect: { style: 'solid', color: '#111827', cornerRadius: 6 },
            });
            stores.history.commit();
            stores.editor.setSelectedId('priv-1');

            expect(stores.editor.selectedEffectShape?.type).toBe('redact');
            expect(stores.editor._hasSnapshotConsumer()).toBe(false);

            // Switch redact style to frosted -> becomes snapshot consumer
            stores.editor.setEffectStyle({ style: 'frosted', strength: 24 });
            stores.history.commit();
            expect(stores.editor.selectedEffectShape?.effect?.style).toBe('frosted');
            expect(stores.editor._hasSnapshotConsumer()).toBe(true);

            // Convert frosted redact -> mosaic via store action
            expect(stores.editor.convertEffectType('mosaic', { blockSize: 22 })).toBe(true);
            stores.history.commit();
            expect(stores.editor.selectedEffectShape?.type).toBe('mosaic');
            expect(stores.editor.selectedEffectShape?.effect?.blockSize).toBe(22);

            // Undo back to frosted redact, then redo back to mosaic
            stores.history.undo();
            expect(stores.editor.getShape('priv-1')?.type).toBe('redact');
            expect(stores.editor.getShape('priv-1')?.effect?.style).toBe('frosted');
            stores.history.redo();
            expect(stores.editor.getShape('priv-1')?.type).toBe('mosaic');
            stores.history.undo();

            // Document serialization & normalization roundtrip
            const doc = stores.editor.serializeProject();
            const restored = normalizeShape(doc.shapes[0]);
            expect(restored.type).toBe('redact');
            expect(restored.effect).toEqual({
                style: 'frosted',
                color: '#111827',
                strength: 24,
                cornerRadius: 6,
            });

            // Restore into a fresh runtime and verify full shape recovery
            const restoredStores = new ScreenHelloRuntime();
            try {
                restoredStores.editor.restoreProject(doc);
                expect(restoredStores.editor.getShape('priv-1')?.type).toBe('redact');
                expect(restoredStores.editor.getShape('priv-1')?.effect?.style).toBe('frosted');
            } finally {
                restoredStores.dispose();
            }
        } finally {
            stores.dispose();
        }
    });

    it('provides well-formed privacy and spotlight presets', () => {
        expect(PRIVACY_PRESETS.length).toBeGreaterThanOrEqual(5);
        expect(SPOTLIGHT_PRESETS.length).toBeGreaterThanOrEqual(3);
        for (const preset of PRIVACY_PRESETS) {
            expect(['blur', 'mosaic', 'redact']).toContain(preset.type);
            expect(normalizeEffect(preset.type, preset.effect)).toEqual(expect.objectContaining({
                cornerRadius: preset.effect.cornerRadius,
            }));
        }
    });
});
