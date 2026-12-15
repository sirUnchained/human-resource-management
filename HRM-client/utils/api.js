const API_BASE_URL = 'http://localhost:3000/api/v1';

// Capture the script URL at load time so we can resolve the app root later.
// document.currentScript is only non-null during synchronous script execution.
const API_SCRIPT_URL = (() => {
    const cs = document.currentScript;
    if (cs && cs.src) return cs.src;
    // Fallback: find the <script> tag by filename
    const el = document.querySelector('script[src$="/api.js"], script[src$="api.js"]');
    return el && el.src ? el.src : null;
})();

/**
 * Resolve the app's root URL, e.g. "http://host/app/" or "http://host/".
 * api.js lives in <root>/utils/api.js, so one level up gives the app root.
 */
function getAppRoot() {
    if (API_SCRIPT_URL) return new URL('..', API_SCRIPT_URL).href;
    return window.location.origin + '/';
}

/**
 * Navigate to the app's index.html regardless of the current page depth.
 * Safe to call from root-level pages (login.html) and subdirectories
 * (employee-panel/attendance.html) alike.
 */
function redirectToIndex() {
    const target = new URL('index.html', getAppRoot()).href;
    // Guard against reload loops if we're already on index.html
    if (window.location.href === target) return;
    window.location.href = target;
}

/**
 * Perform an API request against API_BASE_URL.
 * @param {Object}  opts
 * @param {string}  opts.url     - Path appended to API_BASE_URL (e.g. "/auth/login").
 * @param {string} [opts.method] - HTTP method, defaults to "GET".
 * @param {Object} [opts.body]   - Request payload (will be JSON-stringified).
 * @param {boolean} [opts.auth]  - Attach Bearer token from localStorage if true.
 */
async function apiRequest({ url, method = 'GET', body = null, auth = false }) {
    const headers = { 'Content-Type': 'application/json' };

    if (auth) {
        const token = localStorage.getItem('accessToken');
        if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const res = await fetch(API_BASE_URL + url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : null,
        });

        const result = await res.json();

        if (!res.ok) {
            await handleApiError(result, url);
            throw result;
        }

        return result;
    } catch (err) {
        console.error('API Error:', err);
        throw err;
    }
}

/**
 * Show user-facing feedback for an API error.
 * Handles NestJS validation arrays, 401 auto-refresh, and single-message errors.
 * @param {Object} error      - Parsed response body from the API.
 * @param {string} requestUrl - The path that was requested (used to skip
 *                              token-refresh on auth endpoints themselves).
 */
async function handleApiError(error, requestUrl = '') {
    if (!error) {
        showToast('An unknown error occurred', 'error');
        return;
    }

    // NestJS validation errors (message is an array)
    if (Array.isArray(error.message)) {
        error.message.forEach(msg => showToast(msg, 'error'));
        return;
    }

    if (error.statusCode === 401) {
        // Never attempt a token refresh for auth endpoints themselves:
        // - /auth/login   401 → bad credentials; user must stay on the login page
        // - /auth/refresh 401 → we're already trying to refresh; recursing loops forever
        // - /auth/register, /auth/logout → same idea
        const isAuthEndpoint = requestUrl.startsWith('/auth/');

        if (!isAuthEndpoint) {
            const refreshToken = localStorage.getItem('refreshToken');

            if (refreshToken) {
                try {
                    const result = await apiRequest({
                        url: '/auth/refresh',
                        method: 'POST',
                        body: { refreshToken },
                    });

                    if (result.success) {
                        localStorage.removeItem('accessToken');
                        localStorage.removeItem('refreshToken');

                        // Store the new session
                        localStorage.setItem('accessToken', result.data.accessToken);
                        localStorage.setItem('refreshToken', result.data.refreshToken);
                        window.location.reload();
                    } else {
                        redirectToIndex();
                    }
                } catch {
                    redirectToIndex();
                }
            } else {
                redirectToIndex();
            }

            return; // 401 has been handled — do not fall through
        }
        // For auth endpoints, fall through so the error message gets shown.
    }

    // Bad Request with a single message
    if (typeof error.message === 'string') {
        showToast(error.message, 'error');
        return;
    }

    showToast('Server error', 'error');
}