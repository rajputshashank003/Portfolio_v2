// Checks the typing page in a real browser: whole runs, mistakes, the settings menu, the papers, a phone keyboard,
// leaving the page and smoothness.
//   npm run build && npm run preview -- --strictPort
//   node .agents/skills/clack-typing-test/scripts/check-page.mjs [address] [part of a check's name, to run only that one]
// Needs Node 22 or newer and Google Chrome, which runs hidden with a throwaway profile. Set CHROME to its path if it is
// not found. The address is http://localhost:4173 unless given. All checks take about 45 seconds. They work against
// `npm run dev` too, but only a build is worth timing.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [site = 'http://localhost:4173', only = ''] = process.argv.slice(2);
const chrome = process.env.CHROME ?? [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((path) => existsSync(path));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// --- a small remote control for Chrome ----------------------------------------------------------------------------------

const CODES = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27 };

const open = async ({ width, height, phone = false }) => {
    const profile = mkdtempSync(join(tmpdir(), 'clack-check-'));
    const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio'];
    const browser = spawn(chrome, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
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

    const errors = [];
    const waiting = new Map();
    let id = 0;
    socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description);
        const answer = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) answer?.reject(new Error(message.error.message));
        else answer?.resolve(message.result);
    };
    const call = (method, params, sessionId) => new Promise((resolve, reject) => {
        id += 1;
        waiting.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params = {}) => call(method, params, sessionId);

    const run = async (code) => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(() => { ${code} })()`, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description);
        return result.value;
    };
    const resize = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 3 : 2, mobile: phone });
    const go = async (path) => {
        await send('Page.navigate', { url: site + path });
        const ready = path === '/clack' ? '.clack-field' : '#root > .fixed';
        for (let i = 0; i < 100; i += 1) {
            if (await run(`return document.querySelector('${ready}') !== null`)) break;
            await sleep(100);
        }
        await sleep(700);
    };
    const key = async (name, { alt = false, held = false } = {}) => {
        const event = { key: name, modifiers: alt ? 1 : 0, windowsVirtualKeyCode: CODES[name] ?? name.toUpperCase().charCodeAt(0) };
        const text = name === 'Enter' ? '\r' : name.length === 1 ? name : undefined;
        await send('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text, autoRepeat: held, commands: alt ? ['deleteWordBackward'] : [] });
        await send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
    };
    const click = async (selector) => {
        const [x, y] = await run(`const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2];`);
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x - 20, y });
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); // the controls hide while typing until the mouse moves
        for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
        await sleep(350);
    };
    const tap = async (x, y) => {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(250);
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await resize(width, height);
    if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
        window.soundsPlayed = 0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...when) { window.soundsPlayed += 1; return start.apply(this, when); };
    ` });

    return {
        errors, send, run, resize, go, key, click, tap,
        store: (name, value) => run(`localStorage.setItem('clack-${name}', '${value}')`),
        storeNight: () => run(`localStorage.setItem('theme', 'dark')`),
        isNight: () => run(`return document.documentElement.dataset.clack === 'night'`),
        phase: () => run(`return document.querySelector('.clack-stage').dataset.phase`),
        focused: () => run(`return document.activeElement.className === 'clack-field'`),
        sounds: () => run('return window.soundsPlayed'),
        menuOpen: () => run(`return document.querySelector('.clack-menu').hasAttribute('data-open')`),
        // What is printed so far, as "letter:state" pairs.
        printed: () => run(`return [...document.querySelectorAll('[data-part=print] [data-state]')].filter((cell) => cell.dataset.state).map((cell) => cell.dataset.letter + ':' + cell.dataset.state)`),
        // The words still to type, read from the paper as a person would.
        upcoming: () => run(`
            const cells = [...document.querySelectorAll('[data-part=print] .clack-line')].flatMap((line) => [...line.children, document.createElement('i')]);
            const last = cells.findLastIndex((cell) => cell.dataset.state);
            return cells.slice(last + 1).map((cell) => cell.textContent || ' ').join('').trim().split(/ +/);
        `),
        close: async () => {
            browser.kill();
            await new Promise((resolve) => browser.once('exit', resolve));
            rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
        },
    };
};

// --- the checks ---------------------------------------------------------------------------------------------------------

const LAPTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844, phone: true };
const KEYBOARD_OPEN = [390, 480]; // what a phone keyboard leaves free
const row = (n, view = 'main') => `[data-view=${view}] .clack-row:nth-of-type(${n})`; // a row of the settings menu
const PACE = 118; // ms per key, about 100 wpm

const checks = {
    'a whole run on a laptop': [LAPTOP, async (page, check) => {
        await page.go('/clack');
        await page.click('[aria-label="15 seconds"]');
        check(await page.focused(), 'the buttons do not take the focus');
        const began = Date.now();
        for (let count = 0; (await page.phase()) !== 'done';) {
            const [word] = await page.upcoming();
            for (const letter of `${word} `) {
                await page.key(letter);
                count += 1;
                await sleep(began + count * PACE - Date.now());
            }
        }
        const seconds = (Date.now() - began) / 1000;
        check(Math.abs(seconds - 15) < 1.5, 'ends when the time is up', `${seconds.toFixed(1)} s`);
        await sleep(2000);
        const report = await page.run(`return document.querySelector('.clack-report').innerText.replace(/\\s+/g, ' ')`);
        check(Math.abs(parseInt(report) - 12000 / PACE) < 6 && report.includes('100% accuracy'), 'the results match what was typed', report);
        await page.key('q');
        check(await page.phase() === 'done', 'late letters leave the results alone');
        await page.key('Enter');
        check(await page.phase() === 'ready', 'enter brings new words');
        await page.key('Tab');
        await page.key('Enter');
        await sleep(200);
        check(await page.focused() && await page.phase() === 'ready', 'so does tab, then enter');
    }],

    'mistakes and the settings menu': [{ width: 1280, height: 720 }, async (page, check) => {
        await page.go('/clack');
        await page.key(' ');
        await page.key('Backspace');
        check(await page.phase() === 'ready', 'space and backspace do not start the clock');
        const [first, second] = await page.upcoming();
        await page.key(first[0] === 'z' ? 'y' : 'z');
        check(await page.phase() === 'typing' && (await page.printed()).at(-1) === (first[0] === 'z' ? 'y:bad' : 'z:bad'), 'a wrong letter starts it and prints what was hit');
        await page.key('Backspace');
        check((await page.printed()).length === 0, 'backspace takes it back');
        for (const letter of `${first}xx`) await page.key(letter);
        check((await page.printed()).at(-1) === 'xx:bad', 'extra letters are struck over the gap');
        for (const letter of ['Backspace', 'Backspace', ' ', 'Backspace', second[0]]) await page.key(letter);
        check((await page.printed()).length === first.length + 1, 'backspace does not go back into a right word');
        await page.key('Backspace', { alt: true });
        check((await page.printed()).length === first.length, 'option or ctrl with backspace clears the word');
        await page.key('x', { held: true });
        check((await page.printed()).length === first.length, 'a held key does not repeat');
        const heard = await page.sounds();
        await page.click('[aria-label="Settings"]');
        await sleep(350);
        check(await page.menuOpen() && await page.focused(), 'the settings menu opens and leaves the typing focus alone');
        await page.click(row(2));
        await page.key(second[0]);
        check(heard > 10 && await page.sounds() === heard, 'keys are heard until the sound is switched off');
        check(!(await page.menuOpen()), 'typing on closes the menu');
        await page.click('[aria-label="Settings"]');
        await sleep(350);
        await page.click(row(1));
        check(await page.run(`return document.documentElement.dataset.clack`) === 'night', 'the lamp switch brings the night');
        await page.click(row(3));
        check(await page.run(`return getComputedStyle(document.querySelector('.clack-light'), '::after').animationName`) === 'clack-chase', 'the blinking switch makes the lights blink');
        await page.key('Escape');
        check(!(await page.menuOpen()) && await page.phase() === 'typing', 'esc closes only the menu');
        await page.key('Escape');
        check(await page.phase() === 'ready' && (await page.printed()).length === 0, 'the next esc brings new words');
        await page.go('/clack');
        check(await page.run(`return document.documentElement.dataset.clack + document.querySelector('.clack-stage').hasAttribute('data-blink')`) === 'nighttrue', 'both choices are remembered');
    }],

    'papers and typing settings': [{ width: 1280, height: 720 }, async (page, check) => {
        // Contrast of the print on the paper in use, worked out from the colours as the browser draws them.
        const contrast = () => page.run(`
            const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            const probe = document.querySelector('.clack').appendChild(document.createElement('i'));
            const mix = (...layers) => {
                pen.clearRect(0, 0, 1, 1);
                for (const layer of layers) { probe.style.color = layer; pen.fillStyle = getComputedStyle(probe).color; pen.fillRect(0, 0, 1, 1); }
                const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            const day = 'var(--paper)', dark = 'var(--night)', lit = 'rgb(var(--light))';
            const found = document.documentElement.dataset.clack === 'day'
                ? { ghost: ratio(mix(day, 'var(--ghost)'), mix(day)), ink: ratio(mix('var(--ink)'), mix(day)) }
                : { ghost: Math.min(ratio(mix(lit, 'var(--ghost)'), mix(lit)), ratio(mix('#fff', 'var(--ghost)'), mix(dark))), ink: ratio(mix('var(--ink)'), mix(lit)) };
            probe.remove();
            return found;
        `);
        const backdrop = () => page.run(`return [document.documentElement, document.querySelector('#root > .fixed')].map((element) => getComputedStyle(element).backgroundColor)`);
        const solid = (colour) => colour !== 'transparent' && !/(, 0\)|\/ 0\))$/.test(colour);
        const white = (colour) => /^(rgb\(255, 255, 255\)|color\(srgb 1 1 1\))$/.test(colour);
        const openPapers = async () => {
            await page.click('[aria-label="Settings"]');
            await sleep(350);
            await page.click(row(4));
            await sleep(350);
        };

        await page.go('/clack');
        check((await backdrop()).every(white), 'the page and the header are white by day, not see-through');
        await openPapers();
        const names = await page.run(`return [...document.querySelectorAll('.clack-sheets .clack-sheet')].map((sheet) => sheet.dataset.clackPaper)`);
        const colours = new Set();
        const weak = [];
        for (const lamp of ['day', 'night']) {
            for (const [i, name] of names.entries()) {
                await page.click(`.clack-sheets button:nth-child(${i + 1})`);
                await sleep(400);
                if (lamp === 'day') colours.add(await page.run(`return getComputedStyle(document.querySelector('.clack-day')).backgroundImage`));
                const { ghost, ink } = await contrast();
                if (ghost < (lamp === 'day' ? 4.5 : 3) || ink < 7) weak.push(`${name} by ${lamp}: words ${ghost.toFixed(2)}, ink ${ink.toFixed(2)}`);
            }
            if (lamp === 'night') break;
            await page.click(row(2, 'paper'));
            await sleep(400);
            const [around, bar] = await backdrop();
            check(solid(around) && !white(around) && around === bar, 'the tint colours the page and the header alike');
            await page.click(row(1, 'paper'));
            await sleep(350);
            await page.click(row(1));
            await sleep(900);
            await page.click(row(4));
            await sleep(350);
        }
        check(colours.size === names.length && names.length === 6, 'every paper has its own colour');
        check(weak.length === 0, 'the print is readable on every paper by day and night', weak.join(' | '));
        check(await page.focused() && await page.phase() === 'ready', 'choosing a paper keeps the words and the typing focus');

        await page.click(row(1, 'paper'));
        await sleep(350);
        await page.click(row(5));
        await sleep(350);
        await page.click(row(2, 'typing'));
        await page.click(row(3, 'typing'));
        const [first] = await page.upcoming();
        check(/^([A-Z]|\d)/.test(first), 'punctuation and numbers bring new words at once', first);
        await page.key('Escape');
        for (const letter of `${first} `) await page.key(letter);
        check((await page.printed()).every((cell) => cell.endsWith(':hit')), 'capitals, marks and digits can be typed');
        await page.go('/clack');
        check(await page.run(`const { clackPaper, clackTint } = document.documentElement.dataset; return clackPaper === '${names.at(-1)}' && clackTint === ''`) && /^([A-Z]|\d)/.test((await page.upcoming())[0]), 'the paper, the tint and the kind of words are remembered');
    }],

    'a phone with its keyboard': [PHONE, async (page, check) => {
        const compose = async (word) => {
            for (let end = 1; end <= word.length; end += 1) {
                await page.send('Input.imeSetComposition', { text: word.slice(0, end), selectionStart: end, selectionEnd: end });
                await sleep(30);
            }
        };
        const commit = (text) => page.send('Input.insertText', { text });

        await page.go('/clack');
        await page.click('[aria-label="15 seconds"]');
        await page.tap(195, 300);
        check(await page.focused(), 'tapping the paper opens the keyboard');
        await page.resize(...KEYBOARD_OPEN);
        await sleep(300);
        const words = await page.upcoming();
        await compose(words[0]);
        check((await page.printed()).join() === [...words[0]].map((letter) => `${letter}:hit`).join(), 'a composed word prints each letter once');
        await commit(`${words[0]} `);
        const typo = words.findIndex((word, i) => i > 0 && word.length > 2);
        for (const word of words.slice(1, typo)) await commit(`${word} `);
        await compose(`${words[typo][0]}q${words[typo].slice(2)}`);
        await commit(`${words[typo]} `);
        check((await page.printed()).includes('q:bad'), 'auto-correction does not fix a mistake');
        for (const word of words.slice(typo + 1, typo + 7)) await commit(`${word} `);
        await sleep(400);
        const gap = await page.run(`
            const pill = document.querySelector('.clack-pill').getBoundingClientRect();
            const rod = document.querySelector('.clack-rod').getBoundingClientRect();
            return pill.bottom <= innerHeight && pill.left >= 0 && pill.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth ? pill.top - rod.bottom : 0;
        `);
        check(gap > 20, 'everything fits above the keyboard');
        await page.click('[aria-label="Settings"]');
        await sleep(400);
        const menuFits = await page.run(`const menu = document.querySelector('.clack-menu'); const box = menu.getBoundingClientRect(); return box.top >= 58 && box.left >= 0 && box.right <= innerWidth && menu.scrollHeight <= menu.clientHeight + 1;`);
        check(menuFits, 'so does the settings menu');
        await page.click('[aria-label="Settings"]');

        while (await page.phase() !== 'done') await sleep(50);
        await page.tap(195, 300);
        check(await page.phase() === 'done', 'a tap just after the end does not wipe the results');
        await page.resize(PHONE.width, PHONE.height);
        await sleep(2300);
        const [rod, carriage] = await page.run(`
            const stage = document.querySelector('.clack-stage').getBoundingClientRect();
            const body = document.querySelector('.clack-body').getBoundingClientRect();
            return [(document.querySelector('.clack-rod').getBoundingClientRect().top - stage.top) / stage.height, body.x + body.width / 2 - innerWidth / 2];
        `);
        check(Math.abs(rod - 0.58) < 0.01 && Math.abs(carriage) < 1, 'the results use the whole screen once the keyboard closes');
        await page.click('[aria-label="Settings"]');
        const fits = await page.run(`const menu = document.querySelector('.clack-menu').getBoundingClientRect(); return menu.left >= 0 && menu.right <= innerWidth;`);
        await page.tap(195, 300);
        check(fits && !(await page.menuOpen()) && await page.phase() === 'done', 'a tap beside the settings menu closes only the menu');
        await page.tap(195, 300);
        check(await page.phase() === 'ready', 'the next tap brings new words');
    }],

    'leaving the page': [LAPTOP, async (page, check) => {
        const item = (name) => `[...document.querySelectorAll('#root > .fixed .cursor-pointer')].find((entry) => entry.textContent === '${name}')`;
        const header = () => page.run(`
            const bar = document.querySelector('#root > .fixed');
            const style = (element) => { const { color, backgroundColor, borderColor, opacity } = getComputedStyle(element); return [color, backgroundColor, borderColor, opacity]; };
            return JSON.stringify([[bar, ...bar.querySelectorAll('*')].map(style), style(document.documentElement), document.documentElement.getAttributeNames()]);
        `);
        await page.go('/portfolio');
        await page.storeNight();
        await page.store('seen', '1'); // or the marks that say "new" would be gone afterwards
        await page.store('paper', 'mint');
        await page.store('tint', 'on');
        await page.go('/portfolio');
        const footer = () => page.run(`return document.body.innerText.includes('Built by rajputshashank')`);
        const before = await header();
        const footerBefore = await footer();
        await page.run(`${item('clack')}.click()`);
        await sleep(900);
        check(await page.phase() === 'ready' && await page.isNight() && await header() !== before, 'the menu entry opens it, and the header follows its night');
        const scrolls = await page.run('return document.documentElement.scrollHeight > innerHeight');
        check(footerBefore && !(await footer()) && !scrolls, 'the footer is gone here, and the page does not scroll');
        await page.key((await page.upcoming())[0][0]);
        await page.run(`${item('portfolio')}.click()`);
        await sleep(900);
        check(await footer(), 'the footer is back on the other pages');
        check(await header() === before, 'every colour of the header is back afterwards');
        for (let i = 0; i < 12; i += 1) { // a session that ends too late only goes wrong now and then
            await page.run(`${item('clack')}.click()`);
            await sleep(150);
            await page.run(`${item('portfolio')}.click()`);
            await sleep(100);
        }
    }],
};

// The processor is slowed down on purpose, to stand in for an older phone and laptop.
const smoothness = ([width, height, phone], slowdown) => [{ width, height, phone }, async (page, check) => {
    await page.go('/clack');
    await page.storeNight();
    await page.store('blink', 'on');
    await page.go('/clack');
    check(await page.isNight(), 'it is night');
    await page.run(`document.querySelector('.clack-field').focus()`);
    const words = await page.upcoming();
    await page.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
    await page.run(`
        window.frameTimes = [];
        window.answers = [];
        let previous = 0;
        const next = (time) => { if (previous) frameTimes.push(time - previous); previous = time; requestAnimationFrame(next); };
        requestAnimationFrame(next);
        addEventListener('keydown', ({ timeStamp }) => requestAnimationFrame(() => setTimeout(() => answers.push(performance.now() - timeStamp))), true);
    `);
    const keys = [...words.join(' ')].slice(0, 80);
    const began = Date.now();
    for (let i = 0; i < keys.length; i += 1) {
        await page.key(keys[i]);
        await sleep(began + (i + 1) * 85 - Date.now()); // about 140 wpm
    }
    const { frames, answer } = await page.run(`return { frames: frameTimes, answer: [...answers].sort((a, b) => a - b)[Math.floor(answers.length / 2)] }`);
    const late = frames.filter((time) => time > 25);
    check(late.length <= frames.length * 0.01, 'no stutter while typing fast at night with blinking lights', `${late.length} late frames of ${frames.length}, longest ${Math.max(...frames).toFixed(0)} ms`);
    check(answer < 40, 'letters appear at once', `${answer.toFixed(0)} ms after the key`);
}];

const inTurn = {
    'smoothness, laptop slowed 4 times': smoothness([1440, 900, false], 4),
    'smoothness, phone slowed 6 times': smoothness([...KEYBOARD_OPEN, true], 6),
};

let failed = 0;
const perform = async ([name, [size, steps]]) => {
    const lines = [name];
    const check = (ok, what, detail) => {
        if (!ok) failed += 1;
        lines.push(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? ` (${detail})` : ''}`);
    };
    const page = await open(size);
    try {
        await steps(page, check);
        check(page.errors.length === 0, 'no errors on the page', page.errors.join(' | '));
    } catch (error) {
        check(false, 'stopped early', error.message);
    }
    await page.close();
    console.log(lines.join('\n'));
};

const chosen = (group) => Object.entries(group).filter(([name]) => name.includes(only));
await Promise.all(chosen(checks).map(perform));
for (const entry of chosen(inTurn)) await perform(entry); // alone, or they would slow each other down
console.log(failed ? `\n${failed} checks failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
