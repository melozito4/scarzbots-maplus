(function () {
    'use strict';

    const CHANNEL = '__scarz_bridge__';

    window.addEventListener('message', (event) => {
        if (event.source !== window) return;
        const data = event.data;
        if (!data || data.channel !== CHANNEL || data.dir !== 'req') return;

        const id = data.id;
        const reply = (payload) => {
            window.postMessage(Object.assign({ channel: CHANNEL, dir: 'res', id }, payload), window.location.origin);
        };

        try {
            chrome.runtime.sendMessage({ type: 'fetch', url: String(data.url) }, (res) => {
                const err = chrome.runtime.lastError;
                if (err || !res) {
                    reply({ ok: false, error: err ? err.message : 'no response' });
                    return;
                }
                reply(res);
            });
        } catch (e) {
            reply({ ok: false, error: String((e && e.message) || e) });
        }
    });
})();
