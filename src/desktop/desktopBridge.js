import { Channel, invoke as tauriInvoke } from '@tauri-apps/api/core';
import { DESKTOP_BRIDGE_EPOCH, createDesktopToken, isDesktopToken } from './desktopToken';
import { localeOptions } from '../i18n/locales';

let localeSequence = 0;
let themeSequence = 0;
let systemSubscriptionSequence = 0;

export const DESKTOP_ENVIRONMENT_SCHEMA_VERSION = 1;
const SUPPORTED_PLATFORMS = new Set(['linux', 'macos', 'windows']);
const SUPPORTED_THEMES = new Set(['dark', 'light']);
const SAFE_TOKEN = /^[a-zA-Z0-9._+-]{1,64}$/;

const invalidEnvironment = () => new Error('desktop-environment-invalid');

export const normalizeDesktopEnvironment = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidEnvironment();
    const environment = /** @type {Record<string, unknown>} */ (value);
    if (environment.schemaVersion !== DESKTOP_ENVIRONMENT_SCHEMA_VERSION) throw invalidEnvironment();
    if (environment.runtime !== 'tauri') throw invalidEnvironment();
    if (typeof environment.platform !== 'string' || !SUPPORTED_PLATFORMS.has(environment.platform)) {
        throw invalidEnvironment();
    }
    if (typeof environment.arch !== 'string' || !SAFE_TOKEN.test(environment.arch)) throw invalidEnvironment();
    if (typeof environment.appVersion !== 'string' || !SAFE_TOKEN.test(environment.appVersion)) {
        throw invalidEnvironment();
    }
    if (typeof environment.debug !== 'boolean') throw invalidEnvironment();

    return Object.freeze({
        schemaVersion: DESKTOP_ENVIRONMENT_SCHEMA_VERSION,
        runtime: 'tauri',
        platform: environment.platform,
        arch: environment.arch,
        appVersion: environment.appVersion,
        debug: environment.debug,
    });
};

export const readDesktopEnvironment = async (invoke = tauriInvoke) => {
    try {
        const environment = normalizeDesktopEnvironment(await invoke('desktop_environment'));
        return Object.freeze({ status: 'ready', environment });
    } catch {
        return Object.freeze({ status: 'unavailable', reason: 'desktop-bridge-unavailable' });
    }
};

export const DESKTOP_STATE_SCHEMA_VERSION = 1;
const DESKTOP_STATE_STATUSES = new Set(['initialized', 'ready', 'migrated', 'unavailable']);

const invalidDesktopState = () => new Error('desktop-state-invalid');

export const normalizeDesktopStateStatus = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidDesktopState();
    const status = /** @type {Record<string, unknown>} */ (value);
    const keys = Object.keys(status);
    if (keys.length !== 3
        || !['schemaVersion', 'status', 'dataSchemaVersion'].every((key) => Object.hasOwn(status, key))
        || status.schemaVersion !== DESKTOP_STATE_SCHEMA_VERSION
        || !DESKTOP_STATE_STATUSES.has(status.status)
        || status.dataSchemaVersion !== 1) {
        throw invalidDesktopState();
    }
    return Object.freeze({
        schemaVersion: DESKTOP_STATE_SCHEMA_VERSION,
        status: status.status,
        dataSchemaVersion: 1,
    });
};

export const readDesktopStateStatus = async (invoke = tauriInvoke) => {
    try {
        return Object.freeze({
            status: 'ready',
            state: normalizeDesktopStateStatus(await invoke('desktop_state_status')),
        });
    } catch {
        return Object.freeze({ status: 'unavailable', reason: 'desktop-state-unavailable' });
    }
};

export const DESKTOP_SYSTEM_SCHEMA_VERSION = 1;
const SHORTCUT_AVAILABILITY = new Set(['registered', 'unavailable']);
const TRAY_AVAILABILITY = new Set(['ready', 'unavailable']);

const invalidSystemStatus = () => new Error('desktop-system-status-invalid');

export const normalizeDesktopSystemStatus = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidSystemStatus();
    const status = /** @type {Record<string, unknown>} */ (value);
    if (status.schemaVersion !== DESKTOP_SYSTEM_SCHEMA_VERSION
        || !SHORTCUT_AVAILABILITY.has(status.shortcut)
        || !['Ctrl+Shift+H', 'Command+Shift+H'].includes(String(status.shortcutAccelerator))
        || !TRAY_AVAILABILITY.has(status.tray)
        || !['ready', 'unavailable'].includes(status.singleInstance)) {
        throw invalidSystemStatus();
    }
    return Object.freeze({
        schemaVersion: DESKTOP_SYSTEM_SCHEMA_VERSION,
        shortcut: status.shortcut,
        shortcutAccelerator: status.shortcutAccelerator,
        tray: status.tray,
        singleInstance: status.singleInstance,
    });
};

export const readDesktopSystemStatus = async (invoke = tauriInvoke) => {
    try {
        return Object.freeze({
            status: 'ready',
            system: normalizeDesktopSystemStatus(await invoke('desktop_system_status')),
        });
    } catch {
        return Object.freeze({ status: 'unavailable', reason: 'desktop-system-unavailable' });
    }
};

export const setDesktopLocale = async (locale, invoke = tauriInvoke, { epoch = DESKTOP_BRIDGE_EPOCH } = {}) => {
    if (!localeOptions.some(({ value }) => value === locale)) throw new Error('desktop-locale-invalid');
    localeSequence += 1;
    await invoke('desktop_set_locale', { locale, epoch, sequence: localeSequence });
};

export const setDesktopTheme = async (theme, invoke = tauriInvoke, { epoch = DESKTOP_BRIDGE_EPOCH } = {}) => {
    if (typeof theme !== 'string' || !SUPPORTED_THEMES.has(theme)) throw new Error('desktop-theme-invalid');
    themeSequence += 1;
    await invoke('desktop_set_theme', { theme, epoch, sequence: themeSequence });
};

const normalizeSystemEvent = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)
        || value.schemaVersion !== DESKTOP_SYSTEM_SCHEMA_VERSION
        || value.action !== 'capture-primary'
        || !['shortcut', 'tray'].includes(value.source)) return null;
    return Object.freeze({
        schemaVersion: DESKTOP_SYSTEM_SCHEMA_VERSION,
        action: 'capture-primary',
        source: value.source,
    });
};

/**
 * @param {(event: {schemaVersion: number, action: 'capture-primary', source: 'shortcut' | 'tray'}) => void} handler
 * @param {{invoke?: typeof tauriInvoke, ChannelType?: typeof Channel, tokenFactory?: () => string, epoch?: string}} [options]
 */
export const subscribeDesktopSystemEvents = async (handler, {
    invoke = tauriInvoke,
    ChannelType = Channel,
    tokenFactory = createDesktopToken,
    epoch = DESKTOP_BRIDGE_EPOCH,
} = {}) => {
    if (typeof handler !== 'function') throw new Error('desktop-system-handler-invalid');
    const subscriptionToken = tokenFactory();
    if (!isDesktopToken(subscriptionToken)) throw new Error('desktop-system-subscription-invalid');
    systemSubscriptionSequence += 1;
    const sequence = systemSubscriptionSequence;
    const channel = new ChannelType((value) => {
        const event = normalizeSystemEvent(value);
        if (event) handler(event);
    });
    try {
        await invoke('desktop_subscribe_system_events', {
            subscriptionToken,
            onEvent: channel,
            epoch,
            sequence,
        });
    } catch {
        throw new Error('desktop-system-subscribe-failed');
    }
    let active = true;
    return async () => {
        if (!active) return;
        active = false;
        await invoke('desktop_unsubscribe_system_events', { subscriptionToken }).catch(() => {});
    };
};
