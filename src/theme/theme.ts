import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'light' | 'dark';

const KEY = 'theme';
const page = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

// What the visitor chose. Null follows the system: they have not chosen, or chose what the system says anyway.
let choice: Theme | null = null;
let saved = true;

const recall = () => {
    try {
        const stored = localStorage.getItem(KEY);
        choice = stored === 'light' || stored === 'dark' ? stored : null;
    } catch {
        // storage is blocked: nothing was chosen yet
    }
};

const remember = () => {
    try {
        if (choice) localStorage.setItem(KEY, choice);
        else localStorage.removeItem(KEY);
        saved = true;
    } catch {
        saved = false; // blocked or full: the choice lasts until the page is closed
    }
};

const systemTheme = (): Theme => (system.matches ? 'dark' : 'light');
const wanted = () => choice ?? systemTheme();
const shown = () => page.dataset.theme as Theme;

const apply = () => {
    page.dataset.theme = wanted();
    listeners.forEach((listener) => listener());
};

const paintBrowserBar = () =>
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', shown() === 'dark' ? '#0a0a0c' : '#ffffff');

const sync = () => {
    if (saved) recall();
    if (wanted() === shown()) return;
    apply();
    paintBrowserBar();
};

let icon: HTMLElement | null = null;
let change: ViewTransition | null = null;

/** True while the light moves. What moves by itself on the page waits for it. */
export const isChanging = () => change !== null;

// The light moves over pictures of the page, and on a phone those begin behind the address bar. So the picture of the
// lamp says where it is, not the lamp.
const aim = () => {
    const { transform, width, height } = getComputedStyle(page, '::view-transition-group(lamp)');
    const { e, f } = new DOMMatrix(transform);
    page.style.setProperty('--x', `${e + parseFloat(width) / 2}px`);
    page.style.setProperty('--y', `${f + parseFloat(height) / 2}px`);
};

/** The daylight drains into the switch that was pressed, or spreads out from it. The styles are in theme.css. */
const reveal = (from: HTMLElement) => {
    const { x, y } = from.getBoundingClientRect();
    page.style.setProperty('--far', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    const night = wanted() === 'dark';
    page.dataset.reveal = night ? 'night' : 'day';
    icon?.style.removeProperty('view-transition-name');
    icon = (from.firstElementChild ?? from) as HTMLElement;
    icon.style.setProperty('view-transition-name', 'lamp');

    const current = document.startViewTransition(() => flushSync(apply));
    change = current;
    current.ready.then(aim, () => {}); // no pictures when the next press cuts it short

    // The browser shows pictures of the page meanwhile, and a press on a picture reaches nothing: pass it on.
    const pass = (event: MouseEvent) => {
        current.skipTransition();
        if (event.target !== page) return;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        target?.closest<HTMLElement>('input, textarea')?.focus();
        target?.dispatchEvent(new MouseEvent('click', event));
    };
    // It stays after the end: a press may begin on the picture and be let go later. And it is on <html>, because iPhones
    // send no click for a tap there when only the window listens.
    page.addEventListener('click', pass, { capture: true, once: true });

    // the header sits next to the browser's bar, and is the first to get light and the last to lose it
    (night ? current.finished : current.updateCallbackDone).then(paintBrowserBar);
    current.finished.finally(() => {
        if (change === current) change = null;
    });
};

/** `from` is the switch that was pressed. Without it, the change happens at once. */
export const toggleTheme = (from?: HTMLElement) => {
    const theme = wanted() === 'dark' ? 'light' : 'dark';
    choice = theme === systemTheme() ? null : theme;
    remember();
    // Clack plays its own dusk and dawn
    if (from && 'startViewTransition' in document && !('clack' in page.dataset)) reveal(from);
    else {
        apply();
        paintBrowserBar();
    }
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const useTheme = () => useSyncExternalStore(subscribe, shown);

sync();
system.addEventListener('change', sync);
addEventListener('storage', sync);
addEventListener('pageshow', sync);
document.addEventListener('visibilitychange', sync);

// The old page is a still picture: scrolled away from the new one, it would tear.
addEventListener('scroll', () => change?.skipTransition(), { passive: true });

// A press on the pictures must not take the focus from a text field.
page.addEventListener('mousedown', (event) => {
    if (change && event.target === page) event.preventDefault();
});

// A held Enter would press a switch 30 times a second, and the page would flicker.
page.addEventListener('keydown', (event) => {
    if (event.repeat && (event.target as Element).closest('[aria-pressed], [role="switch"]')) event.preventDefault();
});
