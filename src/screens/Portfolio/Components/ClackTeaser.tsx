import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { TbVolume, TbVolumeOff } from 'react-icons/tb';
import type { createSound } from '../../Clack/sound';
import { isChanging } from '../../../theme/theme';
import './clackTeaser.css';

// One line of Clack on the home page. It types a line by itself once it is in view, then waits for the visitor:
// click the paper (tap, on a phone) and type the next line. Same paper, same carriage, same sounds as /clack.

type Sound = ReturnType<typeof createSound>;
type Phase = 'demo' | 'ready' | 'typing' | 'done';
type Line = { id: number; target: string; typed: string };

const COLUMNS = 26; // the longest line below
const DEMO = 'a typing test that clacks.';
const LINES = ['every key lands like ink.', 'the lamp is on tonight.', 'type fast, then faster.', 'one more line, then sleep.'];
const SHOWN = 5; // lines kept on the paper; older ones have gone over the top

// the same small unevenness /clack gives each letter: how hard it was struck, how far it dropped, how it leans
const ink = (line: number, at: number): CSSProperties => {
    const n = Math.abs(Math.sin(line * 91.7 + at * 12.9898) * 43758.5453) % 1;
    const m = Math.abs(Math.sin(line * 17.3 + at * 78.233) * 24634.6345) % 1;
    return {
        '--press': (0.8 + n * 0.2).toFixed(3),
        '--drop': `${((m - 0.5) * 0.06).toFixed(3)}em`,
        '--lean': `${((n - 0.5) * 2.4).toFixed(2)}deg`,
    } as CSSProperties;
};

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {
    sound: Sound;
    night: boolean;
    muted: boolean;
    onMute: () => void;
    /** Called on the visitor's first press, so the sounds can start: browsers only allow sound after one. */
    wake: () => void;
};

const ClackTeaser = ({ sound, night, muted, onMute, wake }: Props) => {
    const root = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);
    const [cell, setCell] = useState(14);
    const [width, setWidth] = useState(560);
    const [height, setHeight] = useState(0);
    // What the keys act on lives in refs, read and written at once: several letters can come in one input event
    // (fast typing, a paste, a phone's keyboard), and each must build on the one before. State only draws it.
    const [phase, setPhaseState] = useState<Phase>('demo');
    const phaseRef = useRef<Phase>('demo');
    const setPhase = useCallback((value: Phase) => {
        phaseRef.current = value;
        setPhaseState(value);
    }, []);
    const [lines, setLinesState] = useState<Line[]>(() =>
        reducedMotion()
            ? [{ id: 0, target: DEMO, typed: DEMO }, { id: 1, target: LINES[0], typed: '' }]
            : [{ id: 0, target: DEMO, typed: '' }],
    );
    const linesRef = useRef(lines);
    const setLines = useCallback((value: Line[]) => {
        linesRef.current = value;
        setLinesState(value);
    }, []);
    const [focused, setFocused] = useState(false);
    const [strikes, setStrikes] = useState(0);
    const [oops, setOops] = useState(false);
    const [returning, setReturning] = useState(false);
    const [result, setResult] = useState<{ wpm: number; accuracy: number } | null>(null);
    const stats = useRef({ keys: 0, wrong: 0, startedAt: 0 });
    const next = useRef(1);

    // one letter's width, from the width of the box: the line and the carriage always fit
    useLayoutEffect(() => {
        const element = root.current!;
        const measure = () => {
            const w = element.clientWidth;
            setWidth(w);
            setHeight(element.clientHeight);
            setCell(Math.max(9, Math.min(15, Math.floor(w / 34))));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (reducedMotion()) setPhase('ready');
    }, [setPhase]);

    const current = lines[lines.length - 1];
    const margin = Math.round((width - COLUMNS * cell) / 2);
    const at = Math.min(current.typed.length, current.target.length);
    const x = margin + (at + 0.5) * cell;
    const panAt = (column: number) => ((margin + (column + 0.5) * cell) / width) * 2 - 1;

    const carriageReturn = useCallback(() => {
        setReturning(true);
        window.setTimeout(() => setReturning(false), 420);
    }, []);

    const newLine = useCallback(
        (withSound: boolean) => {
            const target = LINES[next.current % LINES.length];
            next.current += 1;
            const all = linesRef.current;
            setLines([...all.slice(-(SHOWN - 1)), { id: all[all.length - 1].id + 1, target, typed: '' }]);
            setResult(null);
            setPhase('ready');
            stats.current = { keys: 0, wrong: 0, startedAt: 0 };
            carriageReturn();
            if (withSound) sound.play('feed', 0.6);
        },
        [carriageReturn, sound, setLines, setPhase],
    );

    // the line it types by itself, once, when at least half of it is in view
    useEffect(() => {
        if (phase !== 'demo') return;
        const element = root.current!;
        let timer = 0;
        let typed = 0;
        const later = (next: () => void, wait: number) => {
            timer = window.setTimeout(() => (isChanging() ? later(next, 100) : next()), wait);
        };
        const step = () => {
            typed += 1;
            setLines([{ ...linesRef.current[0], typed: DEMO.slice(0, typed) }]);
            setStrikes((n) => n + 1);
            if (typed < DEMO.length) {
                const ch = DEMO[typed];
                later(step, (ch === ' ' ? 150 : 72) + Math.abs(Math.sin(typed * 7.13)) * 70);
            } else {
                later(() => {
                    next.current = 0;
                    newLine(false);
                }, 900);
            }
        };
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting || timer) return;
                observer.disconnect();
                later(step, 600);
            },
            { threshold: 0.5 },
        );
        observer.observe(element);
        return () => {
            observer.disconnect();
            window.clearTimeout(timer);
        };
    }, [phase, newLine, setLines]);

    const flashOops = () => {
        setOops(true);
        window.setTimeout(() => setOops(false), 160);
    };

    const finish = (line: Line) => {
        const { keys, wrong, startedAt } = stats.current;
        const right = [...line.typed].filter((ch, i) => ch === line.target[i]).length;
        const minutes = Math.max(1000, performance.now() - startedAt) / 60000;
        setResult({ wpm: Math.round(right / 5 / minutes), accuracy: Math.round(((keys - wrong) / Math.max(1, keys)) * 100) });
        setPhase('done');
        window.setTimeout(() => sound.play('bell', 0), 120);
    };

    const type = (ch: string) => {
        const phase = phaseRef.current;
        if (phase === 'demo' || phase === 'done') return;
        const all = linesRef.current;
        const line = all[all.length - 1];
        if (line.typed.length >= line.target.length) return;
        const right = ch === line.target[line.typed.length];
        if (phase === 'ready') {
            setPhase('typing');
            stats.current.startedAt = performance.now();
        }
        stats.current.keys += 1;
        if (!right) {
            stats.current.wrong += 1;
            flashOops();
        }
        sound.play(ch === ' ' ? 'space' : right ? 'strike' : 'dull', panAt(line.typed.length));
        setStrikes((n) => n + 1);
        const updated = { ...line, typed: line.typed + ch };
        setLines([...all.slice(0, -1), updated]);
        if (updated.typed.length === updated.target.length) finish(updated);
    };

    const erase = () => {
        const all = linesRef.current;
        const line = all[all.length - 1];
        if (phaseRef.current !== 'typing' || !line.typed) return;
        sound.play('back', panAt(line.typed.length - 1));
        setLines([...all.slice(0, -1), { ...line, typed: line.typed.slice(0, -1) }]);
    };

    // The field always holds one space, so a phone's delete key has something to delete and says so.
    const SENTINEL = ' ';
    const onInput = (event: React.FormEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        const value = input.value;
        if (value.length < SENTINEL.length) erase();
        else for (const ch of value.slice(SENTINEL.length)) type(ch);
        input.value = SENTINEL;
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Backspace' && event.currentTarget.value === SENTINEL) {
            // desktop: handled here, so the field keeps its space
            event.preventDefault();
            erase();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (phaseRef.current === 'done') newLine(true);
        } else if (event.key === 'Escape') {
            event.currentTarget.blur();
        }
    };

    const start = () => {
        wake();
        const input = field.current!;
        input.value = SENTINEL;
        input.focus({ preventScroll: true });
        if (phaseRef.current === 'demo') {
            next.current = 0;
            newLine(false);
        } else if (phaseRef.current === 'done') newLine(true);
    };

    const hint = () => {
        if (phase === 'demo') return null;
        if (phase === 'done' && result)
            return (
                <>
                    <b>{result.wpm} wpm</b> · {result.accuracy}% ·{' '}
                    <Link to="/clack" onClick={(event) => event.stopPropagation()}>
                        now try 30 seconds
                    </Link>
                </>
            );
        if (phase === 'typing') return focused ? null : <><span className="ct-keys">click the paper to carry on</span><span className="ct-touch">tap the paper to carry on</span></>;
        return focused ? 'type the line above' : <><span className="ct-keys">click the paper, then type</span><span className="ct-touch">tap the paper, then type</span></>;
    };

    const last = lines.length - 1;

    return (
        <div
            ref={root}
            className="ct"
            style={{ '--c': `${cell}px`, ...(height && { '--rod': `${Math.round(height - cell * 5.6)}px` }) } as CSSProperties}
            data-night={night || undefined}
            data-phase={phase}
            data-return={returning || undefined}
            onClick={start}
            role="group"
            aria-label="Try Clack: click the paper and type the line">
            <div className="ct-paper">
                <i className="ct-day" />
                <i className="ct-dusk" />
                <div className="ct-beam" style={{ transform: `translateX(${x}px)` }}>
                    <i />
                </div>
                <i className="ct-grain" />
            </div>
            <div className="ct-text" aria-hidden="true">
                {lines.map((line, i) => {
                    const age = last - i;
                    const beam = 5.1 + age * 2.4; // half the lamp's light at this line, in letters
                    return (
                        <div
                            key={line.id}
                            className="ct-line"
                            style={{ left: margin, transform: `translateY(${-age * cell * 2.1}px)`, opacity: [1, 0.62, 0.38, 0.2, 0.08][age] ?? 0 }}>
                            {[...line.target].map((ch, j) => {
                                const typed = line.typed[j];
                                const lit = Math.abs(j - at) < beam || undefined;
                                if (typed === undefined) return <span key={j} data-lit={lit}>{ch}</span>;
                                const state = typed === ch ? 'hit' : 'bad';
                                return (
                                    <span key={j} data-state={state} data-lit={lit} style={ink(line.id, j)}>
                                        {typed === ' ' && state === 'bad' ? '·' : typed}
                                    </span>
                                );
                            })}
                        </div>
                    );
                })}
                <i className="ct-caret" style={{ transform: `translateX(${x}px)` }} />
            </div>
            <div className="ct-rod">
                <i />
                <i />
            </div>
            <div className="ct-carriage" style={{ transform: `translateX(${x}px)` }}>
                <div className="ct-arm" key={strikes} data-strike={strikes > 0 || undefined}>
                    <i />
                    <i />
                </div>
                <div className="ct-body">
                    <i className="ct-slot" />
                    <i className="ct-light" data-part="busy" data-on={phase === 'typing' || undefined} />
                    <i className="ct-light" />
                    <i className="ct-light" data-part="oops" data-on={oops || undefined} />
                </div>
            </div>
            <p className="ct-hint" aria-live="polite">
                {hint()}
            </p>
            <button
                type="button"
                className="ct-sound"
                aria-label={muted ? 'Turn the sound on' : 'Turn the sound off'}
                aria-pressed={!muted}
                onClick={(event) => {
                    event.stopPropagation();
                    onMute();
                }}>
                {muted ? <TbVolumeOff size={18} /> : <TbVolume size={18} />}
            </button>
            <input
                ref={field}
                className="ct-field"
                aria-label="Type the line on the paper"
                defaultValue={SENTINEL}
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                data-gramm="false"
                data-1p-ignore=""
                data-lpignore="true"
                onInput={onInput}
                onKeyDown={onKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
            />
        </div>
    );
};

export default ClackTeaser;
