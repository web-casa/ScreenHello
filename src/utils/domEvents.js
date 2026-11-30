export const isEditableTarget = (target) => {
    if (!target || typeof target.isContentEditable !== 'boolean') return false;
    return target.isContentEditable
        || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
};

const isElementVisible = (element) => {
    if (!element || typeof element !== 'object') return false;
    if (element.hidden || element.getAttribute?.('aria-hidden') === 'true') return false;
    if (element.style?.display === 'none' || element.style?.visibility === 'hidden') return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const computed = window.getComputedStyle(element);
        if (computed.display === 'none' || computed.visibility === 'hidden') return false;
    }
    return true;
};

/**
 * Returns true while an Ant Design modal/drawer or ARIA modal dialog is visibly open,
 * so canvas-level paste and keyboard shortcuts cannot bleed through active dialogs.
 */
export const hasOpenOverlay = (root = typeof document !== 'undefined' ? document : null) => {
    if (!root || typeof root.querySelectorAll !== 'function') return false;
    const selectors = [
        '.ant-modal-wrap',
        '.ant-drawer-open',
        '[role="dialog"][aria-modal="true"]',
        '[role="alertdialog"][aria-modal="true"]',
    ];
    for (const selector of selectors) {
        const nodes = root.querySelectorAll(selector);
        for (const node of nodes) {
            if (isElementVisible(node)) return true;
        }
    }
    return false;
};
