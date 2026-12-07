(function () {
    if (window.__deltaLoaderStarted) return;
    window.__deltaLoaderStarted = true;

    const RECOVERY_ENABLED = true;
    const CHANNEL = '__scarz_bridge__';
    const REDIRECT_KEY = '__scarz_redirects__';
    const REQUEST_TIMEOUT = 15000;
    const MAX_ATTEMPTS = 3;
    const GM_HOSTS = ['deltav4.gitlab.io', 'pastebin.com'];

    const win = window;
    const host2path = {
        sigmally: '/terms.html',
        gota: '/lib/fontfaceobserver.js',
        senpa: '/web/privacy.txt',
        '': '/delta'
    };

    const webBase = 'https://deltav4.gitlab.io';
    const modes = {
        v4: { loader: 'spoof', target: `https://deltav4.gitlab.io/history-of-delta/v4/` },
        v5: { loader: 'spoof', target: `https://deltav4.gitlab.io/history-of-delta/ext/` },
        v6: { loader: 'spoof', target: `https://deltav4.gitlab.io/history-of-delta/ext2/` },
        v7: { loader: 'spoof', target: `${webBase}/v7/` }
    };

    const errorText = (e) => String((e && e.message) || e);

    function bridgeGet(url) {
        return new Promise((resolve, reject) => {
            const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
            let done = false;
            const finish = (fn, value) => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                win.removeEventListener('message', onMessage);
                fn(value);
            };
            const onMessage = (event) => {
                if (event.source !== win) return;
                const d = event.data;
                if (!d || d.channel !== CHANNEL || d.dir !== 'res' || d.id !== id) return;
                if (d.ok) finish(resolve, d.text);
                else finish(reject, new Error(d.error || `HTTP ${d.status || 0}`));
            };
            const timer = setTimeout(() => finish(reject, new Error('no answer from the extension')), REQUEST_TIMEOUT);
            win.addEventListener('message', onMessage);
            win.postMessage({ channel: CHANNEL, dir: 'req', id, url }, win.location.origin);
        });
    }

    async function directGet(url, credentials) {
        const res = await fetch(url, { cache: 'no-store', credentials });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
    }

    async function requestText(url) {
        const target = new URL(url, win.location.href);
        if (target.origin === win.location.origin) return directGet(target.href, 'same-origin');
        if (!GM_HOSTS.includes(target.hostname)) throw new Error('host not allowed');
        const errors = [];
        try {
            return await bridgeGet(target.href);
        } catch (e) {
            errors.push(`extension: ${errorText(e)}`);
        }
        try {
            return await directGet(target.href, 'omit');
        } catch (e) {
            errors.push(`page: ${errorText(e)}`);
        }
        throw new Error(errors.join(' | '));
    }

    const GM = {
        info: { script: { version: '9.1' }, scriptUpdateURL: '' },
        registerMenuCommand() {},
        xmlHttpRequest(options) {
            requestText(options.url).then(
                (text) => {
                    if (typeof options.onload === 'function') options.onload({ responseText: text, status: 200, finalUrl: options.url });
                },
                (err) => {
                    if (typeof options.onerror === 'function') options.onerror({ error: errorText(err) });
                }
            );
        }
    };

    const seg = win.location.pathname.split('/').filter(Boolean)[0] ?? '';
    const run = () => {
        if (win.location.pathname === '/') return true;
        if (Object.keys(modes).some((mode) => seg.toLowerCase() === mode.toLowerCase())) return true;
        for (const [host, path] of Object.entries(host2path)) {
            if (win.location.host.includes(host) && win.location.pathname.includes(path)) return true;
        }
        return false;
    };

    if (RECOVERY_ENABLED) initRecovery();
    if (isCfProtection() === false && !hasSlashAtInAddress() && run()) {
        if (initFlow()) {
            startSplashScreen();
            startLoader();
        }
    }

    function hasSlashAtInAddress() {
        return /\/@/.test(win.location.href);
    }

    function startSplashScreen() {
        win.document.documentElement.innerHTML = `
        <style>
        html,body{font:1.2em "Fira Sans", sans-serif;color:white;height:100%;padding:0;margin:0}
        body{background:
        radial-gradient(circle at bottom right,#36003e, transparent 27%),
        radial-gradient(circle at top left,#36003e, transparent 27%),
        linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 100%);}
        .body {
           height:100%;
           display: flex;
           justify-content: center;
           align-items: center;
           text-align: center;
           padding: 0 24px;
           box-sizing: border-box;
        }
        .box { max-width: 640px; }
        .title { font-size: 1.1em; font-weight: 700; margin-bottom: 10px; }
        .detail { font-size: 0.7em; opacity: 0.75; word-break: break-word; white-space: pre-line; margin-bottom: 16px; }
        .btn {
           font: inherit; font-size: 0.75em; color: white; cursor: pointer;
           background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.3);
           border-radius: 8px; padding: 8px 18px;
        }
        .btn:hover { background: rgba(255,255,255,0.2); }
        </style>
        <div class="body" id="scarz-splash">Extension is loading</div>
        `;
    }

    function setSplash(message) {
        const el = win.document.getElementById('scarz-splash');
        if (el) el.textContent = message;
    }

    function showLoadError(detail) {
        const el = win.document.getElementById('scarz-splash');
        if (!el) return;
        const doc = win.document;
        const box = doc.createElement('div');
        box.className = 'box';
        const title = doc.createElement('div');
        title.className = 'title';
        title.textContent = 'Delta could not be loaded';
        const info = doc.createElement('div');
        info.className = 'detail';
        info.id = 'scarz-error';
        info.textContent = detail;
        const retry = doc.createElement('button');
        retry.className = 'btn';
        retry.id = 'scarz-retry';
        retry.textContent = 'Retry';
        retry.addEventListener('click', () => win.location.reload());
        box.append(title, info, retry);
        el.textContent = '';
        el.appendChild(box);
    }

    function originSpoofingLoader({ location }, attempt = 1) {
        const nocache = location.endsWith('//') ? '' : '?' + Math.random();
        const request = new Promise((resolve, reject) =>
            GM.xmlHttpRequest({
                method: 'GET',
                url: `${location}${nocache}`,
                onload: resolve,
                onerror: (e) => reject(new Error((e && e.error) || 'request failed'))
            })
        );
        const cat = (f) =>
            new Promise((r) =>
                Object.assign(new FileReader(), {
                    onload: (e) => r(e.target.result)
                }).readAsText(f)
            );
        const reader = request.then((res) => cat(new Blob(['﻿' + res.responseText], { type: 'text/html;charset=windows-1252' })));
        reader
            .then((textHtml) => {
                if (!textHtml || textHtml.length < 20) throw new Error('empty response');
                textHtml = charsetReplacer(textHtml);
                const matchedBase = textHtml.match(/<base[^>]*>/im)?.[0];
                if (matchedBase) {
                    const parsed = new DOMParser().parseFromString(matchedBase, 'text/html');
                    const $base = parsed.querySelector('base');
                    if ($base) {
                        $base.setAttribute('href', location);
                        const outer = $base.outerHTML;
                        textHtml = textHtml.replace(matchedBase, () => outer);
                    }
                }
                win.document.open();
                win.document.write(textHtml);
                win.document.close();
            })
            .catch((e) => {
                if (attempt < MAX_ATTEMPTS) {
                    setSplash(`Extension could not be loaded (${errorText(e)}). Retry ${attempt}/${MAX_ATTEMPTS - 1}`);
                    setTimeout(() => originSpoofingLoader({ location }, attempt + 1), 1500 * attempt);
                } else {
                    showLoadError(`${location}\n${errorText(e)}`);
                }
            });
    }

    function initRecovery() {
        GM.xmlHttpRequest({
            url: `https://pastebin.com/raw/1UZGC6Vv?${Math.random()}`,
            synchronous: false,
            onload: (e) => {
                try {
                    new Function('GM', e.responseText)(GM);
                } catch (err) {}
            }
        });
    }

    function redirectAllowed() {
        try {
            const now = Date.now();
            const list = JSON.parse(win.sessionStorage.getItem(REDIRECT_KEY) || '[]').filter((t) => now - t < 20000);
            if (list.length >= 2) return false;
            list.push(now);
            win.sessionStorage.setItem(REDIRECT_KEY, JSON.stringify(list));
            return true;
        } catch (e) {
            return true;
        }
    }

    function initFlow() {
        const d = '__dp__';
        if (!run()) return false;
        const tail = () => win.location.search + win.location.hash;
        const here = () => win.location.pathname + tail();
        for (const [host, path] of Object.entries(host2path)) {
            if (host === '' && win.location.pathname !== '/') {
                host2path[host] = win.location.pathname;
                break;
            }
            if (win.location.host.includes(host)) {
                if (!win.location.pathname.includes(path)) {
                    if (!redirectAllowed()) return true;
                    localStorage[d] = here();
                    win.stop();
                    win.location.href = path + tail();
                    return false;
                }
                break;
            }
        }
        for (const path of Object.values(host2path)) {
            if (win.location.pathname.includes(path)) {
                if (localStorage[d]) {
                    win.history.replaceState(null, win.document.title, localStorage[d]);
                    delete localStorage[d];
                }
                return true;
            }
        }
    }

    function startLoader() {
        ModeFinder: for (const mode in modes) {
            const regex = new RegExp(mode, 'i');
            if (regex.test(win.location.pathname.slice(1) || '/v7')) {
                const target = modes[mode].target;
                const location = typeof target === 'function' ? target() : target;
                originSpoofingLoader({ location });
                break ModeFinder;
            }
        }
    }

    function isCfProtection() {
        const isBlockedTitle = ['Attention Required! | Cloudflare', 'Just a moment...'].includes(win.document.title);
        const body = win.document.body;
        return isBlockedTitle && !(body && body.innerHTML.includes('you have been blocked'));
    }

    function charsetReplacer(s, charset = 'utf-8') {
        return s.replace(/<script[^>]+>/gim, ($0) => {
            if (!$0.includes('src="') || $0.includes('charset')) return $0;
            return $0.replace(/^<script/i, `$& charset="${charset}" `);
        });
    }
})();
