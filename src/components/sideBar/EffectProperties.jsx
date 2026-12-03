import { useId } from 'react';
import useI18n from '../../i18n/useI18n';
import { observer } from 'mobx-react-lite';
import { Button, Segmented, Slider } from 'antd';
import ColorPicker from '@components/ColorPicker';
import useStores from '@stores/useStores';
import {
    DEFAULT_EFFECTS,
    PRIVACY_EFFECT_TYPES,
    PRIVACY_PRESETS,
    SPOTLIGHT_PRESETS,
} from '@utils/shape/regionEffect';

const REDACT_COLOR_PRESETS = ['#111827', '#000000', '#1e293b', '#f8fafc', '#dc2626'];

/**
 * 区域效果属性面板（M5.9/M5.10/M5.11 + 本地隐私打码增强）。
 *
 * 仅在单选一个区域效果（模糊/马赛克/脱敏遮罩/聚光）标注时由 RightInspector 渲染。
 * 桌面右栏与移动端抽屉共用，故移动端也可直接调整效果参数与无损切换打码方式。
 *
 * 连续交互（slider 拖动）不立即入历史，在 onChangeComplete 时统一 commit；
 * 离散点击（模式切换 / 快捷预设 / 圆角预设）立即提交单步历史。
 */
const EffectProperties = observer(() => {
    const t = useI18n();
    const stores = useStores();
    const modeLabelId = useId();
    const styleLabelId = useId();
    const shape = stores.editor.selectedEffectShape;
    if (!shape) return null;
    const eff = shape.effect || {};
    const isPrivacy = PRIVACY_EFFECT_TYPES.includes(shape.type);
    const commitSlider = () => stores.history.commit('effect');
    const commitColor = () => stores.history.commit('effect-color');
    const commitDiscrete = () => stores.history.commit();

    const applyPrivacyPreset = (preset) => {
        stores.editor.convertEffectType(preset.type, preset.effect);
        commitDiscrete();
    };

    const applySpotlightPreset = (preset) => {
        stores.editor.setEffectStyle(preset.effect);
        commitDiscrete();
    };

    const isPrivacyPresetActive = (preset) => {
        if (shape.type !== preset.type) return false;
        if (preset.type === 'blur') return (eff.strength ?? DEFAULT_EFFECTS.blur.strength) === preset.effect.strength;
        if (preset.type === 'mosaic') return (eff.blockSize ?? DEFAULT_EFFECTS.mosaic.blockSize) === preset.effect.blockSize;
        if (preset.type === 'redact') {
            return (eff.style ?? DEFAULT_EFFECTS.redact.style) === preset.effect.style
                && String(eff.color || DEFAULT_EFFECTS.redact.color).toLowerCase() === preset.effect.color.toLowerCase();
        }
        return false;
    };

    const isSpotlightPresetActive = (preset) => (
        String(eff.overlayColor || '#000000').toLowerCase() === preset.effect.overlayColor.toLowerCase()
        && Math.abs((eff.opacity ?? 0.5) - preset.effect.opacity) < 0.01
    );

    const capsuleRadius = Math.max(
        16,
        Math.min(1000, Math.round(Math.min(Math.abs(shape.width || 64), Math.abs(shape.height || 64)) / 2)),
    );
    const currentCornerRadius = eff.cornerRadius ?? 0;

    return (
        <div className="flex flex-col gap-1" data-testid="effect-properties">
            {isPrivacy && (
                <>
                    <div className="pb-2">
                        <span id={modeLabelId} className="block pb-1.5 font-semibold text-sm">{t("打码方式")}</span>
                        <Segmented
                            block
                            size="small"
                            aria-labelledby={modeLabelId}
                            value={shape.type}
                            options={[
                                { value: 'blur', label: t("模糊") },
                                { value: 'mosaic', label: t("马赛克") },
                                { value: 'redact', label: t("脱敏遮罩") },
                            ]}
                            onChange={(nextType) => {
                                if (stores.editor.convertEffectType(nextType)) commitDiscrete();
                            }}
                        />
                    </div>
                    <div className="pb-3">
                        <label className="block pb-1.5">{t("快捷隐私预设")}</label>
                        <div className="flex flex-wrap gap-1.5">
                            {PRIVACY_PRESETS.map((preset) => {
                                const active = isPrivacyPresetActive(preset);
                                return (
                                    <Button
                                        key={preset.id}
                                        size="small"
                                        type={active ? 'primary' : 'default'}
                                        aria-pressed={active}
                                        data-testid={`privacy-preset-${preset.id}`}
                                        onClick={() => applyPrivacyPreset(preset)}
                                    >
                                        {t(preset.label)}
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}

            {shape.type === 'blur' && (
                <div className="pb-3">
                    <label>{t("模糊强度")}</label>
                    <Slider
                        min={1}
                        max={40}
                        value={eff.strength ?? DEFAULT_EFFECTS.blur.strength}
                        onChange={(v) => stores.editor.setEffectStyle({ strength: v })}
                        onChangeComplete={commitSlider}
                        ariaLabelForHandle={t("模糊强度")}
                    />
                </div>
            )}

            {shape.type === 'mosaic' && (
                <div className="pb-3">
                    <label>{t("马赛克块大小")}</label>
                    <Slider
                        min={4}
                        max={48}
                        value={eff.blockSize ?? DEFAULT_EFFECTS.mosaic.blockSize}
                        onChange={(v) => stores.editor.setEffectStyle({ blockSize: v })}
                        onChangeComplete={commitSlider}
                        ariaLabelForHandle={t("马赛克块大小")}
                    />
                </div>
            )}

            {shape.type === 'redact' && (
                <>
                    <div className="pb-3">
                        <span id={styleLabelId} className="block pb-1.5 font-semibold text-sm">{t("脱敏样式")}</span>
                        <Segmented
                            block
                            size="small"
                            aria-labelledby={styleLabelId}
                            value={eff.style ?? DEFAULT_EFFECTS.redact.style}
                            options={[
                                { value: 'solid', label: t("纯色") },
                                { value: 'stripe', label: t("斜纹") },
                                { value: 'frosted', label: t("磨砂") },
                            ]}
                            onChange={(style) => {
                                stores.editor.setEffectStyle({ style });
                                commitDiscrete();
                            }}
                        />
                    </div>
                    <div className="pb-3">
                        <label>{t("遮罩颜色")}</label>
                        <div className="py-1">
                            <ColorPicker
                                value={eff.color ?? DEFAULT_EFFECTS.redact.color}
                                presets={[{ label: t("推荐"), colors: REDACT_COLOR_PRESETS }]}
                                onChange={(e) => {
                                    stores.editor.setEffectStyle({ color: e.toHexString() });
                                    commitColor();
                                }}
                                size="small"
                                aria-label={t("脱敏遮罩颜色")}
                            />
                        </div>
                    </div>
                    {(eff.style ?? DEFAULT_EFFECTS.redact.style) === 'frosted' && (
                        <div className="pb-3">
                            <label>{t("磨砂模糊强度")}</label>
                            <Slider
                                min={6}
                                max={40}
                                value={eff.strength ?? DEFAULT_EFFECTS.redact.strength}
                                onChange={(v) => stores.editor.setEffectStyle({ strength: v })}
                                onChangeComplete={commitSlider}
                                ariaLabelForHandle={t("磨砂模糊强度")}
                            />
                        </div>
                    )}
                </>
            )}

            {shape.type === 'spotlight' && (
                <>
                    <div className="pb-3">
                        <label className="block pb-1.5">{t("聚光预设")}</label>
                        <div className="flex flex-wrap gap-1.5">
                            {SPOTLIGHT_PRESETS.map((preset) => {
                                const active = isSpotlightPresetActive(preset);
                                return (
                                    <Button
                                        key={preset.id}
                                        size="small"
                                        type={active ? 'primary' : 'default'}
                                        aria-pressed={active}
                                        data-testid={`spotlight-preset-${preset.id}`}
                                        onClick={() => applySpotlightPreset(preset)}
                                    >
                                        {t(preset.label)}
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="pb-3">
                        <label>{t("遮罩颜色")}</label>
                        <div className="py-1">
                            <ColorPicker
                                value={eff.overlayColor ?? '#000000'}
                                onChange={(e) => {
                                    stores.editor.setEffectStyle({ overlayColor: e.toHexString() });
                                    commitColor();
                                }}
                                size="small"
                                aria-label={t("聚光遮罩颜色")}
                            />
                        </div>
                    </div>
                    <div className="pb-3">
                        <label>{t("不透明度")}</label>
                        <Slider
                            min={0}
                            max={1}
                            step={0.05}
                            value={eff.opacity ?? 0.5}
                            onChange={(v) => stores.editor.setEffectStyle({ opacity: v })}
                            onChangeComplete={commitSlider}
                            ariaLabelForHandle={t("聚光不透明度")}
                        />
                    </div>
                </>
            )}

            <div className="pb-3">
                <div className="flex items-center justify-between gap-2 pb-1">
                    <label>{t("圆角")}</label>
                    <div className="flex items-center gap-1">
                        <Button
                            size="small"
                            type={currentCornerRadius === 0 ? 'primary' : 'text'}
                            onClick={() => {
                                stores.editor.setEffectStyle({ cornerRadius: 0 });
                                commitDiscrete();
                            }}
                        >
                            {t("直角")}
                        </Button>
                        <Button
                            size="small"
                            type={currentCornerRadius >= capsuleRadius && currentCornerRadius > 0 ? 'primary' : 'text'}
                            onClick={() => {
                                stores.editor.setEffectStyle({ cornerRadius: capsuleRadius });
                                commitDiscrete();
                            }}
                        >
                            {t("胶囊")}
                        </Button>
                    </div>
                </div>
                <Slider
                    min={0}
                    max={Math.max(60, capsuleRadius)}
                    value={currentCornerRadius}
                    onChange={(v) => stores.editor.setEffectStyle({ cornerRadius: v })}
                    onChangeComplete={commitSlider}
                    ariaLabelForHandle={t("区域效果圆角")}
                />
            </div>
        </div>
    );
});

export default EffectProperties;
