// Checks day and night in a real browser: the first paint, the switch, the moving light, who decides, the shared lamp,
// contrast on every page and state, sizes, old browsers and smoothness.
//   npm run build && npm run preview -- --strictPort
//   node .agents/skills/dark-mode/scripts/check-theme.mjs [address] [part of a check's name, to run only that one]
// Needs Node 22 or newer and Google Chrome, which runs hidden with a throwaway profile. Set CHROME to its path if it is
// not found. The address is http://localhost:4173 unless given. All checks take about 40 seconds. Run them against a
// build: `npm run dev` paints before its styles arrive. No message is ever sent: the mail service is replaced.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [site = 'http://localhost:4173', only = ''] = process.argv.slice(2);
const chrome = process.env.CHROME ?? [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((path) => existsSync(path));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const read = (path) => readFileSync(new URL(`../../../../${path}`, import.meta.url), 'utf8');
const NIGHT_PAGE = read('src/theme/theme.css').match(/--color-white: (#\w{6});/)[1];

// --- a small remote control for Chrome: one hidden browser, a window of its own for each page ----------------------------

const profile = mkdtempSync(join(tmpdir(), 'theme-check-'));
const awake = ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'];
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', ...awake, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const address = await new Promise((resolve, reject) => {
    let output = '';
    browser.stderr.on('data', (data) => {
        output += data;
        const found = output.match(/ws:\/\/\S+/);
        if (found) resolve(found[0]);
    });
    setTimeout(() => reject(new Error('Chrome did not start')), 15000).unref();
});
const socket = new WebSocket(address);
await new Promise((resolve) => (socket.onopen = resolve));

const waiting = new Map();
const pages = new Map();
let id = 0;
socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method) pages.get(message.sessionId)?.(message);
    const answer = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) answer?.reject(new Error(message.error.message));
    else answer?.resolve(message.result);
};
const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    id += 1;
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
});

const SWITCH = `document.querySelector('button[title="Dark mode"]')`;
const ROW = `document.querySelector('.ct-toggle')`;
const entry = (name) => `[...document.querySelectorAll('#root > .fixed .cursor-pointer')].find((item) => item.textContent.trim() === '${name}')`;

// `beside` is a page whose storage the new one shares, like a second tab.
const open = async ({ width = 1440, height = 900, phone = false, system = 'light', media = [], store = {}, before = '', beside } = {}) => {
    const { browserContextId } = beside ?? await call('Target.createBrowserContext');
    const { targetId } = await call('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
    const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => call(method, params, sessionId);
    const errors = [];
    const heard = new Map();
    pages.set(sessionId, ({ method, params }) => {
        if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description);
        heard.get(method)?.(params);
    });

    const run = async (code) => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, returnByValue: true, awaitPromise: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description);
        return result.value;
    };
    const size = {};
    const resize = (w, h) => send('Emulation.setDeviceMetricsOverride', { ...Object.assign(size, { width: w, height: h }), deviceScaleFactor: 1, mobile: phone });
    const setSystem = (value, extra = media) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }, ...extra] });
    const go = async (path = '/') => {
        await send('Page.navigate', { url: site + path });
        for (let i = 0; i < 100; i += 1) {
            if (await run(`return document.readyState === 'complete' && ${SWITCH} !== null`).catch(() => false)) break;
            await sleep(50);
        }
        await sleep(400);
    };
    const move = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    // `element` is code that finds it. The press goes to the place, like a real one: a finger on a phone, else the mouse.
    const place = (element) => run(`const box = ${element}.getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2];`);
    // `held` is how long it is down. Without a `wait` it goes on when the light has come to rest.
    const press = async ([x, y], wait, held = 0) => {
        const [down, up] = phone
            ? [{ type: 'touchStart', touchPoints: [{ x, y }] }, { type: 'touchEnd', touchPoints: [] }]
            : ['mousePressed', 'mouseReleased'].map((type) => ({ type, x, y, button: 'left', clickCount: 1 }));
        await send(`Input.dispatch${phone ? 'Touch' : 'Mouse'}Event`, down);
        await sleep(held);
        await send(`Input.dispatch${phone ? 'Touch' : 'Mouse'}Event`, up);
        await sleep(wait ?? 400);
        while (wait === undefined && await run(`return document.documentElement.matches(':active-view-transition')`)) await sleep(50);
        if (wait === undefined) await sleep(150);
    };
    // Runs code in the page with `image`, a picture of it, and `pixel(x, y)`, the [red, green, blue] at a place.
    const look = async (code, scale = 1) => {
        const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: await run('return scrollX'), y: await run('return scrollY'), ...size, scale } });
        return run(`
            const image = await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob());
            const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
            pen.drawImage(image, 0, 0);
            const dots = pen.getImageData(0, 0, image.width, image.height).data;
            const pixel = (x, y) => { const at = (Math.floor(y * ${scale}) * image.width + Math.floor(x * ${scale})) * 4; return [...dots.subarray(at, at + 3)]; };
            ${code}
        `);
    };
    const key = async (name, code, text = name) => {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, text, windowsVirtualKeyCode: code ?? name.toUpperCase().charCodeAt(0) });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, windowsVirtualKeyCode: code ?? name.toUpperCase().charCodeAt(0) });
    };
    // Which theme everything on the page shows, or what disagrees.
    const theme = () => run(`
        const page = document.documentElement;
        const colour = getComputedStyle(page).backgroundColor;
        const says = {
            page: page.dataset.theme,
            colour: { 'rgb(255, 255, 255)': 'light', '${`rgb(${NIGHT_PAGE.match(/\w\w/g).map((part) => parseInt(part, 16)).join(', ')})`}': 'dark' }[colour] ?? colour,
            bar: { '#ffffff': 'light', '${NIGHT_PAGE}': 'dark' }[document.querySelector('meta[name="theme-color"]').content],
            switch: ${SWITCH}.getAttribute('aria-pressed') === 'true' ? 'dark' : 'light',
            ...(${ROW} && { row: ${ROW}.ariaChecked === 'true' ? 'dark' : 'light', paper: document.querySelector('.ct').hasAttribute('data-night') ? 'dark' : 'light' }),
        };
        if (page.dataset.clack) { says.clack = page.dataset.clack === 'night' ? 'dark' : 'light'; delete says.colour; }
        return new Set(Object.values(says)).size === 1 ? says.page : JSON.stringify(says);
    `);

    await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Network.enable')]);
    await resize(width, height);
    if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await setSystem(system);
    await send('Network.setBlockedURLs', { urls: ['*web3forms*'] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
        ${before}
        try { for (const [name, value] of Object.entries(${JSON.stringify({ 'clack-seen': '1', ...store })})) if (localStorage.getItem(name) === null) localStorage.setItem(name, value); } catch {}
        const real = window.fetch;
        const answers = { sent: ['{"success":true}', 200], failed: ['{"success":false}', 500] };
        window.fetch = (to, ...rest) => (!String(to).includes('web3forms') ? real(to, ...rest) : answers[window.answer] ? Promise.resolve(new Response(answers[window.answer][0], { status: answers[window.answer][1] })) : new Promise(() => {}));
    ` });
    return {
        browserContextId, errors, heard, send, run, go, resize, setSystem, move, place, press, look, key, theme,
        stored: () => run(`return localStorage.getItem('theme')`),
        close: () => call('Target.disposeBrowserContext', { browserContextId }),
    };
};

// --- what a visitor can read ------------------------------------------------------------------------------------------------

// Faint on purpose. Everything else needs 4.5 to 1, and icons 3 to 1.
const FAINT = [
    /^text-3xl/, // the caption above the name, just as faint by day
    /^(Feedback$|placeholder of Your feedback)/, // the published feedback box keeps its own look
];

// Contrast of each text and icon with what is really painted behind it, and every surface left in daylight.
const SCAN = `
    const style = document.createElement('style');
    style.textContent = '* { pointer-events: auto !important } .pointer-light { display: none !important }';
    document.head.append(style);
    const pen = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    const pixel = (...layers) => {
        pen.clearRect(0, 0, 1, 1);
        for (const [colour, alpha = 1] of layers) { pen.globalAlpha = alpha; pen.fillStyle = colour; pen.fillRect(0, 0, 1, 1); }
        return [...pen.getImageData(0, 0, 1, 1).data];
    };
    const solid = (colour) => pixel([colour])[3] / 255;
    const light = (rgb) => { const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [high, low] = [light(a), light(b)].sort((p, q) => q - p); return (high + 0.05) / (low + 0.05); };
    const opacity = (element) => (element ? +getComputedStyle(element).opacity * opacity(element.parentElement) : 1);
    const seen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const behind = (element, x, y) => {
        const stack = document.elementsFromPoint(x, y);
        if (!stack.includes(element)) return null; // covered by something else, or cut off
        const layers = [];
        for (const each of stack.slice(stack.indexOf(element))) {
            const { backgroundColor, backgroundImage } = getComputedStyle(each);
            if (/^(IMG|VIDEO|CANVAS)$/.test(each.tagName) || backgroundImage !== 'none') return each.closest('.ct, .clack') ? null : 'picture'; // Clack checks its papers itself
            layers.unshift([backgroundColor, opacity(each)]);
            if (solid(backgroundColor) * opacity(each) > 0.99) break;
        }
        return [['#fff'], ...layers];
    };
    const found = [];
    const judge = (what, colours, element, x, y, need) => {
        const base = behind(element, x, y);
        if (!base) return;
        const [best, colour] = base === 'picture' ? [0] : colours.map(([colour, alpha]) => [ratio(pixel(...base, [colour, alpha]), pixel(...base)), pixel(...base, [colour, alpha])]).sort((a, b) => b[0] - a[0])[0];
        const hex = (rgb) => '#' + rgb.slice(0, 3).map((part) => part.toString(16).padStart(2, '0')).join('');
        found.push({ what, need, ratio: Math.round(best * 100) / 100, colours: colour ? hex(colour) + ' on ' + hex(pixel(...base)) : 'on a picture', from: element.getAttribute('class') ?? '' });
    };
    const texts = document.createTreeWalker(document.querySelector('#root'), NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
        const { data, parentElement } = texts.currentNode;
        if (!data.trim() || !seen(parentElement)) continue;
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        const box = [...range.getClientRects()].find(({ width, height }) => width > 2 && height > 2);
        if (box) judge(data.trim().slice(0, 40), [[getComputedStyle(parentElement).color, opacity(parentElement)]], parentElement, box.x + Math.min(box.width / 2, 20), box.y + box.height / 2, 4.5);
    }
    for (const field of document.querySelectorAll('input, textarea')) {
        if (!seen(field)) continue;
        const box = field.getBoundingClientRect();
        for (const [part, colour] of [['text', getComputedStyle(field).color], ['placeholder', getComputedStyle(field, '::placeholder').color]]) judge(part + ' of ' + (field.placeholder || field.name), [[colour, opacity(field)]], field, box.x + 20, box.y + box.height / 2, 4.5);
    }
    for (const icon of document.querySelectorAll('#root svg')) {
        const box = icon.getBoundingClientRect();
        if (box.width < 4 || !seen(icon)) continue;
        const colours = [...icon.querySelectorAll('path, circle, line, polyline, polygon, rect, ellipse')].flatMap((shape) => {
            const { fill, stroke } = getComputedStyle(shape);
            return [fill, stroke].filter((colour) => colour !== 'none' && !colour.startsWith('url') && solid(colour)).map((colour) => [colour, opacity(shape)]);
        });
        const holder = icon.parentElement;
        if (colours.length) judge('icon in ' + (holder.ariaLabel || holder.textContent.trim().slice(0, 24) || holder.className), colours, holder, box.x + box.width / 2, box.y + box.height / 2, 3);
    }
    const daylight = [...document.querySelectorAll('#root *')].filter((element) => {
        const { width, height } = element.getBoundingClientRect();
        const { backgroundColor } = getComputedStyle(element);
        return width * height > 900 && seen(element) && solid(backgroundColor) > 0.5 && light(pixel(['#000'], [backgroundColor, opacity(element)])) > 0.35
            && !(height <= 60 && element.matches('a, button, .cursor-pointer, img, .ct-new')) // small things to press, and logos drawn for white paper
            && !element.closest('.ct, .clack');
    }).map((element) => element.getAttribute('class') || element.tagName);
    style.remove();
    return { found, daylight };
`;

const WIDE = { width: 1280, height: 860, system: 'dark' };
const PHONE = { width: 390, height: 844, phone: true, system: 'dark' };
const fillIn = `
    const put = (field, value) => {
        const element = document.querySelector('#contact-' + field);
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
    };
    put('name', 'Test Person');
    put('email', 'test@example.com');
    put('message', 'This is only a test message.');
    await new Promise((done) => setTimeout(done, 60));
`;
const submit = `document.querySelector('#contact button[type=submit]').click();`;
const feedback = `document.querySelector('[data-theme=light]')`;
// The view, the address, what to do there, and at least how many texts and icons it shows (6 if not given; 0 for a picture
// in an open <dialog>).
const STATES = {
    'home': [WIDE, '/'],
    'home on a phone': [PHONE, '/portfolio'],
    'components': [WIDE, '/components'],
    'the counter': [WIDE, '/components/animated-motion-counter'],
    'the feedback box': [WIDE, '/components/feedback-animated-box'],
    'the feedback box, opened': [WIDE, '/components/feedback-animated-box', `${feedback}.click(); await new Promise((done) => setTimeout(done, 500)); ${feedback}.firstElementChild.click();`],
    'an unknown component': [WIDE, '/components/nothing-here'],
    'designs': [WIDE, '/designs'],
    'blockchain': [WIDE, '/blockchain'],
    'opened rows': [WIDE, '/', `document.querySelectorAll('.cursor-pointer, .border-b-1.flex.h-fit').forEach((row) => /^(px-|border-b-1 flex)/.test(row.className) && row.click());`],
    'phone menu': [PHONE, '/', `document.querySelector('.l1').parentElement.click();`],
    'phone menu on /clack': [PHONE, '/clack', `document.querySelector('.l1').parentElement.click();`],
    'form with mistakes': [WIDE, '/', submit],
    'form, sending': [WIDE, '/', `${fillIn} ${submit}`],
    'form, sent': [WIDE, '/', `window.answer = 'sent'; ${fillIn} ${submit}`],
    'form, failed': [WIDE, '/', `window.answer = 'failed'; ${fillIn} ${submit}`],
};
const readable = Object.fromEntries(Object.entries(STATES).map(([name, [view, path, steps, least = 6]]) => [`readable at night: ${name}`, [view, async (page, check) => {
    await page.go(path);
    if (steps) await page.run(steps);
    await sleep(900);
    if (path !== '/clack') await page.resize(view.width, await page.run('return document.documentElement.scrollHeight')); // all of it at once
    await sleep(500);
    const { found, daylight } = await page.run(SCAN);
    const weak = found.filter(({ what, need, ratio }) => ratio < need && !FAINT.some((faint) => faint.test(what)));
    const worst = Math.min(...found.filter(({ what, need }) => need === 4.5 && !FAINT.some((faint) => faint.test(what))).map(({ ratio }) => ratio));
    check(found.length >= least && !weak.length, 'every text and icon', weak.map(({ what, need, ratio, colours, from }) => `"${what}" has ${ratio} and needs ${need}: ${colours}, class "${from}"`).join('; ') || `${found.length}, the weakest text at ${worst}`);
    check(!daylight.length, 'nothing left in daylight', daylight.slice(0, 4).join(' | '));
}]]));

// Half light, half dark, so the letters are compared with the pixels around them. By day this is Clack's own look.
const print = [{ width: 1280, height: 860, media: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, async (page, check) => {
    await page.go();
    const at = await page.place(SWITCH);
    const weakest = { light: [], dark: [] };
    for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.press(at);
        await page.run(`document.head.insertAdjacentHTML('beforeend', '<style>.ct-caret, .ct-grain, .pointer-light { visibility: hidden }</style>')`);
        for (let sheet = 0; sheet < 6; sheet += 1) {
            await page.run(`document.querySelectorAll('.ct-sheet')[${sheet}].click()`);
            await sleep(450);
            weakest[theme].push(await page.look(`
                const level = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
                const letters = [...document.querySelectorAll('.ct-line span')].filter((letter) => letter.textContent.trim()).map((letter) => {
                    const { x, y, width, height } = letter.getBoundingClientRect();
                    const lights = [];
                    for (let i = x; i < x + width; i += 0.5) for (let j = y + 2; j < y + height - 4; j += 0.5) { const [r, g, b] = pixel(i, j).map(level); lights.push(0.2126 * r + 0.7152 * g + 0.0722 * b); }
                    lights.sort((a, b) => a - b);
                    const [dark, paper, light] = [0.025, 0.5, 0.975].map((part) => lights[Math.floor(lights.length * part)] + 0.05);
                    return Math.max(paper / dark, light / paper);
                }).sort((a, b) => a - b);
                return [letters[0], letters[Math.floor(letters.length / 2)]].map((ratio) => Math.round(ratio * 100) / 100);
            `, 2));
        }
    }
    const told = Object.entries(weakest).map(([theme, sheets]) => `${theme} ${sheets.map((pair) => pair.join('/')).join(' ')}`).join(', ');
    check(weakest.dark.every((pair, sheet) => pair.every((ratio, i) => ratio > weakest.light[sheet][i] * 0.8)), 'the letters on all six home papers read about as well as by day', `weakest/middle: ${told}`);
}];

// --- the other checks -------------------------------------------------------------------------------------------------------

const checks = {
    ...Object.fromEntries([['dark', undefined], ['dark', 'light'], ['light', undefined], ['light', 'dark']].map(([system, stored]) => [`the first paint, system ${system}, stored ${stored ?? 'nothing'}`, [{ width: 800, height: 560, system, store: stored ? { theme: stored } : {} }, async (page, check) => {
        const frames = [];
        await page.send('Page.navigate', { url: 'data:text/html,<body style="background:%23777">' });
        await page.send('Fetch.enable', { patterns: [{ urlPattern: '*.css' }] });
        page.heard.set('Fetch.requestPaused', async ({ requestId }) => { await sleep(700); page.send('Fetch.continueRequest', { requestId }); });
        page.heard.set('Page.screencastFrame', ({ data, sessionId }) => { frames.push(data); page.send('Page.screencastFrameAck', { sessionId }); });
        await page.send('Page.startScreencast', { format: 'png', maxWidth: 120, maxHeight: 84 });
        await sleep(200);
        await page.go();
        await page.send('Page.stopScreencast');
        const bright = await page.run(`
            const all = [];
            for (const data of ${JSON.stringify(frames)}) {
                const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
                const pen = new OffscreenCanvas(1, 1).getContext('2d');
                pen.imageSmoothingQuality = 'high';
                pen.drawImage(image, 0, 0, 1, 1);
                all.push(pen.getImageData(0, 0, 1, 1).data[1]);
            }
            return all;
        `);
        const mine = bright.filter((value) => Math.abs(value - 0x77) > 8);
        const dark = (stored ?? system) === 'dark';
        check(mine.length > 0 && mine.every((value) => (dark ? value < 110 : value > 130)), `${dark ? 'dark' : 'light'} from the first frame, with the stylesheet 0.7 s late`, [...new Set(mine)].slice(0, 8).join(' '));
    }]])),

    'the switch': [{}, async (page, check) => {
        await page.go();
        const at = await page.place(SWITCH);
        await page.press(at);
        check(await page.theme() === 'dark' && await page.stored() === 'dark', 'a press brings the night, everywhere', await page.theme());
        await page.go();
        check(await page.theme() === 'dark', 'and it is still night after a reload');
        for (const gap of [40, 150, 300, 450, 520]) {
            await page.press(at, gap, 80);
            await page.press(at, undefined, 80);
        }
        check(await page.theme() === 'dark', 'two quick presses, five times, end where they began', await page.theme());
        for (let i = 0; i < 7; i += 1) await page.press(at, 70);
        await sleep(700);
        check(await page.theme() === 'light' && await page.stored() === null, 'seven presses in half a second end in the day', await page.theme());
        const designs = await page.place(entry('designs'));
        await page.press(at, 180);
        await page.press(designs, 500);
        check(await page.run('return location.pathname') === '/designs', 'a menu entry pressed while the light moves opens');
        await page.run(`${SWITCH}.focus()`);
        await page.key('Enter', 13, '\r');
        await page.key(' ', 32);
        await page.key('Enter', 13, '\r');
        await sleep(700);
        check(await page.theme() === 'light', 'Enter and Space work, also quickly after each other', await page.theme());
        await page.run(`window.changes = 0; new MutationObserver((list) => (changes += list.length)).observe(document.documentElement, { attributeFilter: ['data-theme'] });`);
        for (let i = 0; i < 25; i += 1) {
            await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', text: '\r', windowsVirtualKeyCode: 13, autoRepeat: i > 0 });
            await sleep(33);
        }
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', windowsVirtualKeyCode: 13 });
        const changes = await page.run('return changes');
        check(changes === 1, 'a held Enter counts once', `${changes} changes`);
    }],

    'typing and scrolling meanwhile': [{}, async (page, check) => {
        await page.go();
        await page.run(`document.querySelector('#contact input[name=name]').scrollIntoView({ block: 'center', behavior: 'instant' });`);
        await sleep(300);
        const at = await page.place(SWITCH);
        const field = await page.place(`document.querySelector('#contact input[name=name]')`);
        const typed = () => page.run(`return document.querySelector('#contact input[name=name]').value`);
        await page.press(at, 180);
        await page.press(field, 100);
        for (const letter of 'an') await page.key(letter);
        check(await typed() === 'an', 'a text field pressed while the light moves takes the typing', await typed());
        await page.press(at, 150);
        await page.press(at, 150);
        for (const letter of 'na') await page.key(letter);
        check(await typed() === 'anna', 'and keeps it when the switch is pressed twice', await typed());
        await sleep(700);
        await page.press(at, 150);
        const moving = () => page.run(`return document.documentElement.matches(':active-view-transition')`);
        const before = await moving();
        await page.run(`scrollBy({ top: -60, behavior: 'instant' });`);
        await sleep(80);
        check(before && !await moving(), 'scrolling ends the light, or the page would tear');
    }],

    'who decides': [{}, async (page, check) => {
        await page.go();
        await page.setSystem('dark');
        await sleep(200);
        check(await page.theme() === 'dark' && await page.stored() === null, 'without a choice it follows the system at once, and stores nothing');
        const at = await page.place(SWITCH);
        await page.press(at);
        await page.setSystem('light');
        await sleep(100);
        await page.setSystem('dark');
        await sleep(200);
        check(await page.theme() === 'light' && await page.stored() === 'light', 'a choice stays when the system changes');
        await page.press(at);
        check(await page.theme() === 'dark' && await page.stored() === null, 'choosing what the system says anyway forgets the choice', await page.theme());
        await page.run(`localStorage.setItem('theme', 'purple')`);
        await page.go();
        check(await page.theme() === 'dark', 'a broken stored value counts as no choice');
        await page.go('/clack');
        await page.run(`localStorage.removeItem('theme')`);
        await page.go('/clack');
        check(await page.theme() === 'dark' && await page.stored() === null, 'opening /clack stores nothing');
    }],

    'a second tab, and the way back': [{}, async (page, check) => {
        await page.go();
        const second = await open({ beside: page });
        await second.go('/designs');
        await second.press(await second.place(SWITCH));
        check(await second.theme() === 'dark' && await page.theme() === 'dark', 'a press in one tab changes the other');
        await page.run('window.kept = true');
        await page.send('Page.navigate', { url: 'data:text/html,elsewhere' });
        await sleep(300);
        await second.press(await second.place(SWITCH));
        await page.send('Page.navigateToHistoryEntry', { entryId: (await page.send('Page.getNavigationHistory')).entries.at(-2).id });
        await sleep(600);
        check(await page.run('return window.kept === true') && await page.theme() === 'light', 'a page the browser kept and brings back has caught up', await page.theme());
        check(!second.errors.length, 'no errors in the second tab', second.errors.join(' | '));
    }],

    'the moving light': [{}, async (page, check) => {
        await page.go();
        // Stops the light when it is about as large as a hand around the lamp, and compares two rings around it.
        const ring = (from, x, y) => page.look(`
            const middle = (radius) => Array.from({ length: 24 }, (_, i) => pixel(${x} + radius * Math.cos(i * Math.PI / 12), ${y} + radius * Math.sin(i * Math.PI / 12))[1]).sort((a, b) => a - b)[12];
            return [middle(22), middle(150)];
        `);
        for (const [lamp, name] of [[SWITCH, 'in the header'], [ROW, 'in the Clack section']]) for (const [to, at] of [['night', 415], ['day', 135]]) {
            await page.run(`${lamp}.scrollIntoView({ block: 'center', behavior: 'instant' })`);
            await sleep(100); // scrolling would end the light
            const [x, y] = await page.place(lamp);
            await page.press([x, y], 0);
            const held = await page.run(`
                for (let i = 0; i < 60; i += 1) {
                    const light = document.getAnimations().find(({ animationName }) => animationName === 'daylight');
                    if (light) { light.pause(); light.currentTime = ${at}; return true; }
                    await new Promise(requestAnimationFrame);
                }
            `);
            await sleep(80);
            const [near, far] = await ring(lamp, x, y);
            check(held && near > 200 && far < 60, to === 'night' ? `the daylight drains into the lamp ${name}` : `and spreads out from it`, `brightness ${near} around it, ${far} farther out`);
            await page.run(`document.getAnimations().filter(({ animationName }) => animationName === 'daylight').forEach((light) => light.finish())`);
            await sleep(700);
        }
    }],

    'little motion': [{ media: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, async (page, check) => {
        await page.go();
        await page.press(await page.place(SWITCH), 60);
        check(await page.run(`return !document.getAnimations().some(({ animationName }) => animationName === 'daylight')`), 'no moving light');
        await sleep(500);
        check(await page.theme() === 'dark', 'the night comes all the same');
        await page.move(500, 300);
        await page.move(510, 300);
        check(await page.run(`return getComputedStyle(document.querySelector('.pointer-light')).display`) === 'none', 'no light on the mouse');
    }],

    'one lamp': [{}, async (page, check) => {
        await page.go();
        await page.press(await page.place(ROW));
        check(await page.theme() === 'dark', 'the lamp in the Clack section switches the whole site', await page.theme());
        await page.press(await page.place(entry('clack')));
        check(await page.theme() === 'dark', '/clack opens at night', await page.theme());
        await page.press(await page.place(`document.querySelector('[aria-label="Settings"]')`));
        await page.press(await page.place(`document.querySelector('[data-view=main] .clack-row')`));
        check(await page.theme() === 'light', `Clack's own lamp switches the site`, await page.theme());
        await page.key('Escape', 27, '');
        const letters = await page.run(`return [...document.querySelector('[data-part=print] .clack-line').children].slice(0, 9).map((cell) => cell.textContent || ' ')`);
        const header = await page.place(SWITCH);
        for (const [i, letter] of letters.entries()) {
            if (i === 4) {
                await page.move(header[0] - 9, header[1]);
                await page.press(header, 0);
            }
            await page.key(letter);
            await sleep(40);
        }
        await sleep(300);
        const typed = await page.run(`return document.querySelectorAll('[data-part=print] [data-state]:not([data-state=""])').length`);
        check(typed === letters.filter((letter) => letter !== ' ').length && await page.run(`return document.activeElement.className`) === 'clack-field', 'the header switch in the middle of a run loses no letter', `${typed} letters`);
        await page.press(await page.place(entry('portfolio')));
        check(await page.theme() === 'dark' && await page.run(`return !('clack' in document.documentElement.dataset)`), 'leaving /clack keeps the theme and nothing else', await page.theme());
    }],

    'phone': [{ ...PHONE, system: 'light' }, async (page, check) => {
        await page.go();
        await page.press(await page.place(SWITCH));
        check(await page.theme() === 'dark', 'a tap brings the night');
        check(await page.run(`return getComputedStyle(document.querySelector('.pointer-light')).display`) === 'none', 'no light without a mouse');
        const at = await page.place(SWITCH);
        await page.press(at, 150);
        await page.press(at);
        check(await page.theme() === 'dark', 'two quick taps end where they began', await page.theme());
        await page.press(at, 150);
        await page.press(await page.place(`document.querySelector('.l1').parentElement`));
        await sleep(500);
        check(await page.run(`return document.elementFromPoint(${at}).closest('button') !== ${SWITCH}`) && await page.theme() === 'light', 'the menu, tapped while the light moves, opens');
        await page.resize(844, 390);
        await sleep(300);
        await page.press(await page.place(SWITCH));
        check(await page.theme() === 'dark', 'the switch works when the phone is turned with the menu open', await page.theme());
    }],

    'sizes': [{}, async (page, check) => {
        const wrong = [];
        for (const width of [320, 390, 720, 768, 800, 1024, 1440, 2560]) {
            await page.resize(width, 800);
            await page.go();
            const { cell, high, wide, reached } = await page.run(`
                const button = ${SWITCH}, { x, y, width, height } = button.getBoundingClientRect();
                const measure = () => [document.querySelector('#root > .fixed').offsetHeight, document.documentElement.scrollWidth];
                const reached = button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
                const [high, wide] = measure();
                button.style.display = 'none';
                const [highWithout, wideWithout] = measure();
                return { cell: width, reached, high: high - highWithout, wide: wide - wideWithout };
            `);
            if (!reached || high || wide > 0 || cell < (width >= 768 && width < 800 ? 34 : 43)) wrong.push(`${width}: ${JSON.stringify({ cell, high, wide, reached })}`);
        }
        check(!wrong.length, 'the switch can be pressed and changes neither the height of the header nor the width of the page, 320 to 2560 px', wrong.join(', '));
    }],

    'the light on the mouse': [{ system: 'dark' }, async (page, check) => {
        const light = () => page.run(`const { opacity, translate, display } = getComputedStyle(document.querySelector('.pointer-light')); return { on: display === 'block' && opacity > 0.9, off: opacity < 0.1, at: translate };`);
        await page.go();
        check((await light()).off, 'nothing before the mouse moves');
        for (const x of [500, 510, 520]) await page.move(x, 300);
        await sleep(600);
        const { on, at } = await light();
        check(on && at === '520px 300px', 'it comes to the mouse', at);
        await page.run(`document.documentElement.dispatchEvent(new PointerEvent('pointerleave'))`);
        await sleep(400);
        check((await light()).off, 'and goes when the mouse leaves');
        await page.go('/clack');
        check(await page.run(`return getComputedStyle(document.querySelector('.pointer-light')).display`) === 'none', 'not on /clack, which has its own lamp');
    }],

    'blocked storage and an old browser': [{ before: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); delete Document.prototype.startViewTransition;` }, async (page, check) => {
        await page.go();
        await page.press(await page.place(SWITCH), 100);
        await page.run(`document.dispatchEvent(new Event('visibilitychange'))`);
        check(await page.theme() === 'dark', 'it switches at once and stays');
    }],

    'a choice that cannot be saved': [{ system: 'dark', before: `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };` }, async (page, check) => {
        await page.go();
        await page.press(await page.place(SWITCH));
        await page.run(`document.dispatchEvent(new Event('visibilitychange'))`);
        check(await page.theme() === 'light', 'it lasts until the page is closed');
    }],

    'print and high contrast': [{ system: 'dark' }, async (page, check) => {
        const colours = () => page.run(`const { backgroundColor, color } = getComputedStyle(document.documentElement); return backgroundColor + ' ' + color;`);
        await page.go();
        await page.send('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
        check(await colours() === 'rgb(255, 255, 255) rgb(0, 0, 0)', 'prints dark on white', await colours());
        await page.go('/clack');
        const lightest = await page.run(`
            const pen = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
            return Math.max(...[document.documentElement, ...document.querySelectorAll('.clack-pill button, .clack-line:not(.clack-under *) span')].map((element, i) => {
                pen.fillStyle = getComputedStyle(element)[i ? 'color' : 'backgroundColor'];
                pen.fillRect(0, 0, 1, 1);
                const [red, green, blue] = pen.getImageData(0, 0, 1, 1).data;
                return i ? (red + green + blue) / 3 : 255 - (red + green + blue) / 3;
            }));
        `);
        check(lightest < 140, 'so does /clack', lightest);
        await page.send('Emulation.setEmulatedMedia', { media: '', features: [{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'forced-colors', value: 'active' }] });
        await page.move(500, 300);
        await page.move(510, 300);
        check(await page.run(`return getComputedStyle(document.querySelector('.pointer-light')).display`) === 'none', 'high contrast has no light on the mouse');
    }],

    'readable at night: the typewriter on the home page': print,
    ...readable,
};

// The processor is slowed down on purpose, to stand in for an older phone and laptop. Frames are counted by the browser.
const drawn = async (page, work) => {
    let frames = 0;
    let ended;
    const done = new Promise((resolve) => (ended = resolve));
    page.heard.set('Tracing.dataCollected', ({ value }) => (frames += value.filter(({ name }) => name === 'DrawFrame').length));
    page.heard.set('Tracing.tracingComplete', ended);
    await page.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-devtools.timeline.frame', 'devtools.timeline.frame'], excludedCategories: ['*'] } });
    await work();
    await page.send('Tracing.end');
    await done;
    return frames;
};
const smoothness = (view, slowdown) => [{ ...view, system: 'light' }, async (page, check) => {
    await page.go();
    const at = await page.place(SWITCH);
    await page.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
    await page.run(`
        window.waits = [];
        document.addEventListener('click', ({ timeStamp }) => {
            const look = () => (document.getAnimations().some(({ animationName }) => animationName === 'daylight') ? waits.push(Math.round(performance.now() - timeStamp)) : requestAnimationFrame(look));
            look();
        }, true);
    `);
    const counts = [];
    for (let i = 0; i < 4; i += 1) counts.push(await drawn(page, () => page.press(at, 600)));
    const waits = await page.run('return waits');
    check(waits.length >= 4 && Math.max(...waits) < 250, 'the light starts within a quarter of a second', `${waits.join(', ')} ms`);
    await page.setSystem('light', [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const plain = [];
    for (let i = 0; i < 4; i += 1) plain.push(await drawn(page, () => page.press(at, 600)));
    const middle = (list) => list.sort((a, b) => a - b)[1] + list[2];
    check(middle(counts) >= middle(plain) * 0.9, 'the light moves as smoothly as the plain fade of the browser', `${counts.join(', ')} frames in 0.6 s, the fade ${plain.join(', ')}`);
    if (view.phone) return;
    await page.setSystem('dark');
    const moving = await drawn(page, async () => {
        for (let began = Date.now(), t = 0; t < 1000; t = Date.now() - began) {
            await page.move(720 + 420 * Math.sin(t / 160), 450 + 260 * Math.cos(t / 210));
            await sleep(6);
        }
    });
    check(moving >= 50, 'so does the light on the mouse', `${moving} frames in 1 s`);
}];
const inTurn = {
    'smoothness, laptop slowed 4 times': smoothness({ width: 1440, height: 900 }, 4),
    'smoothness, phone slowed 6 times': smoothness(PHONE, 6),
};

let failed = 0;
const perform = async ([name, [view, steps]]) => {
    const lines = [name];
    const check = (ok, what, detail) => {
        if (!ok) failed += 1;
        lines.push(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? ` (${detail})` : ''}`);
    };
    const page = await open(view);
    try {
        await steps(page, check);
        check(page.errors.length === 0, 'no errors on the page', page.errors.join(' | '));
    } catch (error) {
        check(false, 'stopped early', error.message);
    }
    await page.close();
    console.log(lines.join('\n'));
};

const wanted = (list) => Object.entries(list).filter(([name]) => name.includes(only));
const queue = wanted(checks);
if (!queue.length && !wanted(inTurn).length) {
    failed += 1;
    console.log(`FAIL  no check has "${only}" in its name`);
}
for (const [, route] of only ? [] : read('src/components/ScreenRoutes.tsx').matchAll(/path="([^"]+)"/g)) {
    const opened = new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`);
    if (Object.values(STATES).some(([, path]) => opened.test(path))) continue;
    failed += 1;
    console.log(`FAIL  nobody looks at ${route}: add it to STATES in this script`);
}
await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) await perform(queue.shift());
}));
for (const each of wanted(inTurn)) await perform(each);

await Promise.race([call('Browser.close'), sleep(1500)]);
browser.kill('SIGKILL');
browser.stderr.destroy();
socket.close();
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
console.log(failed ? `\n${failed} to fix` : '\nall fine');
process.exitCode = failed ? 1 : 0;
