/* ============================================================
 * utils/toast.js — lightweight toast notifications
 * Usage: showToast('Saved', 'success')
 * Types: 'success' | 'error' | 'warning' | 'info' (default 'info')
 * ============================================================ */

(function () {
    'use strict';

    const CONTAINER_ID = 'toast-container';
    const STYLE_ID = 'toast-styles';
    const DEFAULT_DURATION = 3500;

    // Colour + icon per type. Unknown types fall back to 'info'.
    const TYPES = {
        success: { color: '#16a34a', icon: '✓' },
        error: { color: '#dc2626', icon: '✕' },
        warning: { color: '#d97706', icon: '!' },
        info: { color: '#2563eb', icon: 'i' },
    };

    // Inject the stylesheet once (instead of inline styles on every node).
    function ensureStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
      #${CONTAINER_ID} {
        position: fixed;
        inset-block-end: 24px;
        inset-inline-end: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: calc(100vw - 48px);
        pointer-events: none;   /* container never blocks the page */
      }

      .toast {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 12px;
        font-size: 14px;
        line-height: 1.4;
        color: #fff;
        background: var(--toast-color, #2563eb);
        box-shadow: 0 10px 24px rgba(0, 0, 0, .25);
        max-width: 360px;
        word-break: break-word;
        cursor: pointer;
        user-select: none;

        /* Initial state: off-screen + transparent so the slide-in animates */
        opacity: 0;
        transform: translateY(16px);
        transition: opacity .25s ease, transform .25s ease;

        pointer-events: auto;   /* individual toasts are clickable */
      }

      .toast.toast--visible {
        opacity: 1;
        transform: translateY(0);
      }

      .toast__icon {
        flex: 0 0 auto;
        width: 20px;
        height: 20px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: rgba(255, 255, 255, .22);
        font-size: 12px;
        font-weight: 700;
      }

      .toast__msg { flex: 1 1 auto; }

      @media (prefers-reduced-motion: reduce) {
        .toast {
          transition: none;
          opacity: 1;
          transform: none;
        }
      }
    `;
        document.head.appendChild(style);
    }

    function ensureContainer() {
        let container = document.getElementById(CONTAINER_ID);
        if (container) return container;

        container = document.createElement('div');
        container.id = CONTAINER_ID;
        // role="status" implies aria-live="polite": screen readers announce
        // added toasts without interrupting current speech.
        container.setAttribute('role', 'status');
        document.body.appendChild(container);
        return container;
    }

    // Double rAF: the single-rAF version can fire *before* the browser has
    // painted the initial `opacity: 0` frame, so no transition is observed.
    function raf2(cb) {
        requestAnimationFrame(() => requestAnimationFrame(cb));
    }

    /**
     * Show a toast notification.
     * @param {string} message
     * @param {'success'|'error'|'warning'|'info'} [type='info']
     * @param {number} [duration] - ms before auto-dismiss (0 = sticky)
     * @returns {{ dismiss: () => void }}
     */
    function showToast(message, type = 'info', duration = DEFAULT_DURATION) {
        ensureStyles();
        const container = ensureContainer();
        const cfg = TYPES[type] || TYPES.info;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.setProperty('--toast-color', cfg.color);

        const icon = document.createElement('span');
        icon.className = 'toast__icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = cfg.icon;

        const msg = document.createElement('span');
        msg.className = 'toast__msg';
        msg.textContent = String(message ?? '');  // textContent: safe, predictable

        toast.append(icon, msg);
        container.appendChild(toast);

        // Trigger the entrance transition on the next painted frame.
        raf2(() => toast.classList.add('toast--visible'));

        // Idempotent dismiss — safe to call from timeout, click, or caller.
        let dismissed = false;
        const dismiss = () => {
            if (dismissed) return;
            dismissed = true;
            toast.classList.remove('toast--visible');

            const cleanup = () => toast.remove();
            // `once` + fallback timeout: handles prefers-reduced-motion where
            // transitionend may never fire.
            toast.addEventListener('transitionend', cleanup, { once: true });
            setTimeout(cleanup, 300);
        };

        toast.addEventListener('click', dismiss);

        if (duration > 0) setTimeout(dismiss, duration);

        return { dismiss };
    }

    // Expose globally — same API contract as the original.
    window.showToast = showToast;
})();