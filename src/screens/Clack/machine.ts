// Draws the typewriter. React renders its empty parts once; from then on this file moves them directly, so a key press
// costs a few style writes and no React render. Everything that moves uses transform or opacity only.
import { wrapWords, type Spot, type Test } from './engine.ts';

// Proportions and timings measured from the reference recordings. Distances are in letter widths ("cells").
const LINE = 2.1; // line spacing
const CURL = 13.7; // radius of the paper roll
const CARRIAGE = 8.2; // carriage width
const STIFFNESS = 42; // carriage spring, critically damped: a step settles in about 100 ms
const STEP_DELAY = 34; // ms before the carriage moves on, so the letter is seen landing first
const LINES_ABOVE = 9;
const LINES_BELOW = 3; // one readable line, one behind the rod, one waiting out of sight
export const REPORT = { wait: 320, line: 300 }; // ms before the results print, and per printed line

interface Row {
    under: HTMLElement;
    print: HTMLElement;
    shades: HTMLElement[];
    cells: HTMLElement[];
    shown: string[];
}

export const createMachine = (root: HTMLElement) => {
    const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const under = part('under');
    const print = part('print');
    const caret = part('caret');
    const beam = part('beam');
    const carriage = part('carriage');
    const arm = part('arm');
    const lights = { busy: part('busy'), oops: part('oops') };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    let test: Test;
    let spots: Spot[] = [];
    const rows = new Map<number, Row>();
    let line = 0; // the line being typed
    let cell = 0;
    let cols = 0;
    let margin = 0;

    let x = 0;
    let goal = 0;
    let speed = 0;
    let moveAt = 0;
    let last = 0;
    let frame = 0;
    let reporting = false;
    let stroke: Animation | null = null;
    const timers = new Map<HTMLElement, number>();

    const setRod = () => {
        const share = root.clientWidth < 640 ? 0.58 : 0.62;
        root.style.setProperty('--rod', `${Math.round(root.clientHeight * share)}px`);
    };

    const measure = () => {
        const width = root.clientWidth;
        const height = root.clientHeight;
        const small = width < 640;
        cell = small ? Math.max(9.5, Math.min(11, width / 35)) : Math.min(20, width / 54, height / 32);
        cols = Math.min(50, Math.floor(width / cell) - (small ? 9 : 12));
        margin = (width - (cols + 1) * cell) / 2; // counts the gap after the last letter, so the carriage fits at both ends
        root.style.setProperty('--cell', `${cell}px`);
        root.style.setProperty('--margin', `${margin}px`);
        setRod();
    };

    // --- carriage -----------------------------------------------------------------------------------------------

    const draw = () => {
        carriage.style.transform = `translate3d(${x - (CARRIAGE / 2) * cell}px, 0, 0)`;
        beam.style.transform = `translate3d(${x}px, 0, 0)`;
    };

    const halt = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        speed = 0;
        reporting = false;
    };

    // The exact solution of a critically damped spring, so it stays stable at any frame rate.
    const tick = (time: number) => {
        const dt = Math.max(0, Math.min(0.05, (time - last) / 1000));
        last = time;
        const waiting = time < moveAt;
        if (!waiting) {
            const gap = x - goal;
            const pull = speed + STIFFNESS * gap;
            const fade = Math.exp(-STIFFNESS * dt);
            x = goal + (gap + pull * dt) * fade;
            speed = (speed - STIFFNESS * pull * dt) * fade;
        }
        if (!waiting && Math.abs(x - goal) < 0.05 && Math.abs(speed) < 1) {
            x = goal;
            speed = 0;
            frame = 0;
        } else {
            frame = requestAnimationFrame(tick);
        }
        draw();
    };

    const moveTo = (target: number, instant = false) => {
        goal = target;
        if (instant || reduced.matches) {
            halt();
            x = target;
            draw();
            return;
        }
        const now = performance.now();
        moveAt = frame ? Math.min(moveAt, now) : now + STEP_DELAY; // already moving: carry straight on
        if (frame) return;
        last = now;
        frame = requestAnimationFrame(tick);
    };

    // --- hammer and lights --------------------------------------------------------------------------------------

    const swing = (duration: number, ...stops: Array<[number, number]>) => {
        if (reduced.matches) return;
        stroke?.cancel();
        const frames = stops.map(([offset, height]) => ({ offset, transform: `translateY(${height * cell}px)` }));
        stroke = arm.animate([{ offset: 0, transform: 'none' }, ...frames, { offset: 1, transform: 'none' }], { duration });
    };

    const flash = (light: HTMLElement, duration: number) => {
        light.dataset.on = '';
        window.clearTimeout(timers.get(light));
        timers.set(light, window.setTimeout(() => delete light.dataset.on, duration));
    };

    // --- paper --------------------------------------------------------------------------------------------------

    const place = () => rows.forEach((row, index) => {
        const up = line - index;
        const angle = Math.min(1.5, (up * LINE) / CURL);
        const squash = up > 0 ? Math.cos(angle) : 1;
        const lift = up > 0 ? CURL * Math.sin(angle) : up * LINE;
        [row.under, row.print].forEach((element) => {
            element.style.transform = `translateY(${-lift * cell}px) scale(${1 - 0.06 * (1 - squash)}, ${squash})`;
            element.style.opacity = angle > 1.25 ? '0' : '1';
        });
    });

    const addRow = (index: number) => {
        const letters = new Array<string>(cols + 1).fill(''); // one spare cell for letters struck past the last word
        spots.forEach((spot, i) => {
            if (spot.line === index) [...test.words[i]].forEach((letter, n) => (letters[spot.col + n] = letter));
        });
        const make = (parent: HTMLElement) => {
            const element = document.createElement('div');
            element.className = 'clack-line';
            const cells = letters.map((letter) => {
                const span = document.createElement('span');
                span.textContent = letter;
                return span;
            });
            element.append(...cells);
            parent.append(element);
            return { element, cells };
        };
        const below = make(under);
        const above = make(print);
        above.cells.forEach((span) => {
            // No two letters are struck alike, but typed ones always stay clearly darker than untyped ones.
            span.style.setProperty('--press', (0.76 + Math.random() * 0.24).toFixed(2));
            span.style.setProperty('--drop', `${((Math.random() - 0.5) * 0.07).toFixed(3)}em`);
            span.style.setProperty('--lean', `${((Math.random() - 0.5) * 2.4).toFixed(2)}deg`);
            span.style.setProperty('--clog', (Math.random() * 0.5).toFixed(2));
        });
        rows.set(index, { under: below.element, print: above.element, shades: below.cells, cells: above.cells, shown: letters });
    };

    const keepRows = () => {
        rows.forEach((row, index) => {
            if (index >= line - LINES_ABOVE && index <= line + LINES_BELOW) return;
            row.under.remove();
            row.print.remove();
            rows.delete(index);
        });
        for (let index = Math.max(0, line - LINES_ABOVE); index <= line + LINES_BELOW; index += 1) if (!rows.has(index)) addRow(index);
    };

    const set = (row: Row, col: number, letters: string, state: '' | 'hit' | 'bad' | 'missed') => {
        if (row.shown[col] === state + letters) return;
        row.shown[col] = state + letters;
        const span = row.cells[col];
        span.dataset.state = state;
        span.dataset.letter = letters;
        span.replaceChildren(...[...letters].map((letter) => {
            const type = document.createElement('b');
            type.textContent = letter;
            return type;
        }));
        row.shades[col].style.visibility = state === 'hit' || state === 'bad' ? 'hidden' : '';
    };

    const paint = (i: number) => {
        const spot = spots[i];
        const row = spot && rows.get(spot.line);
        if (!row) return;
        const word = test.words[i];
        const typed = test.typed[i] ?? '';
        [...word].forEach((letter, n) => {
            if (n < typed.length) set(row, spot.col + n, typed[n], typed[n] === letter ? 'hit' : 'bad');
            else set(row, spot.col + n, letter, i < test.at ? 'missed' : '');
        });
        const extra = typed.slice(word.length).slice(-3);
        set(row, spot.col + word.length, extra, extra ? 'bad' : '');
    };

    const aim = (instant = false) => {
        const spot = spots[test.at];
        const col = spot.col + Math.min(test.typed[test.at].length, test.words[test.at].length);
        const target = margin + (col + 0.5) * cell;
        caret.style.transform = `translateX(${target}px)`;
        moveTo(target, instant);
    };

    const show = (next: Test) => {
        test = next;
        measure();
        spots = wrapWords(test.words, cols);
        line = spots[test.at].line;
        rows.clear();
        under.replaceChildren();
        print.replaceChildren();
        keepRows();
        for (let i = 0; i <= test.at; i += 1) paint(i);
        place();
        aim(true);
    };

    return {
        show,
        // Call after every change to the test. Returns true when the paper moved to another line.
        update: () => {
            if (spots.length !== test.words.length) spots = wrapWords(test.words, cols);
            const next = spots[test.at].line;
            const moved = next !== line;
            if (moved) {
                line = next;
                keepRows();
            }
            [test.at - 1, test.at, test.at + 1].forEach(paint);
            if (moved) place();
            aim();
            return moved;
        },
        strike: () => {
            swing(130, [0.35, -1.55], [0.72, 0.22]);
            flash(lights.busy, 470);
        },
        tuck: () => {
            swing(230, [0.25, 1.6], [0.6, 1.6]);
            flash(lights.busy, 300);
        },
        oops: () => flash(lights.oops, 240),
        pan: () => (root.clientWidth ? (goal / root.clientWidth) * 2 - 1 : 0),
        // Rolls the typed text up to make room for the results, then runs the carriage along each printed line.
        report: (lines: HTMLElement[], onKey: () => void) => {
            line += 6;
            place();
            halt();
            if (reduced.matches) {
                moveTo(root.clientWidth / 2, true);
                return;
            }
            const began = performance.now() + REPORT.wait;
            let keys = 0;
            let current = -1;
            let from = x;
            let to = x;
            reporting = true;
            const run = (time: number) => {
                const t = time - began;
                const index = Math.floor(t / REPORT.line);
                if (index >= lines.length) {
                    frame = 0;
                    reporting = false;
                    moveTo(root.clientWidth / 2);
                    return;
                }
                if (t >= 0) {
                    if (index !== current) {
                        current = index;
                        from = root.getBoundingClientRect().left;
                        const box = lines[index].getBoundingClientRect();
                        to = box.right - from;
                        from = box.left - from;
                    }
                    const done = Math.min(1, (t % REPORT.line) / (REPORT.line * 0.8));
                    x = from + (to - from) * done;
                    draw();
                    if (done < 1 && t > keys * 44) {
                        keys = Math.floor(t / 44) + 1;
                        swing(80, [0.4, -1.2]);
                        onKey();
                    }
                }
                frame = requestAnimationFrame(run);
            };
            frame = requestAnimationFrame(run);
        },
        // The screen changed size under the results, usually because a phone keyboard closed. The print stays as it is.
        refit: () => {
            setRod();
            if (!reporting) moveTo(root.clientWidth / 2);
        },
        end: () => {
            halt();
            stroke?.cancel();
            timers.forEach((timer) => window.clearTimeout(timer));
        },
    };
};
