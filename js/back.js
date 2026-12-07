const ALLOWED_HOSTS = new Set([
    'deltav4.gitlab.io',
    'pastebin.com'
]);

const MAX_CHARS = 48 * 1024 * 1024;

function isAgarSender(sender) {
    try {
        const host = new URL(sender.url || (sender.tab && sender.tab.url) || '').hostname;
        return host === 'agar.io' || host.endsWith('.agar.io');
    } catch (e) {
        return false;
    }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== 'fetch' || typeof msg.url !== 'string') return false;

    if (!isAgarSender(sender)) {
        sendResponse({ ok: false, error: 'sender not allowed' });
        return false;
    }

    let target;
    try {
        target = new URL(msg.url);
    } catch (e) {
        sendResponse({ ok: false, error: 'bad url' });
        return false;
    }

    if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) {
        sendResponse({ ok: false, error: 'host not allowed' });
        return false;
    }

    fetch(target.href, { cache: 'no-store', credentials: 'include', redirect: 'follow' })
        .then(async (res) => {
            const finalHost = new URL(res.url || target.href).hostname;
            if (!ALLOWED_HOSTS.has(finalHost)) throw new Error(`redirected to a blocked host (${finalHost})`);
            const text = await res.text();
            if (text.length > MAX_CHARS) throw new Error('response too large');
            sendResponse({ ok: res.ok, status: res.status, text, error: res.ok ? undefined : `HTTP ${res.status}` });
        })
        .catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));

    return true;
});
