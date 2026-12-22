// One typing session: turns what the text field receives into key strokes, keeps the time, and drives the machine and
// the sounds. The page mounts one of these and ends it on the way out.
import { createTest, erase, scoreTest, typeLetter, typeSpace, type Score, type WordStyle } from './engine.ts';
import { createMachine } from './machine.ts';
import { createSound } from './sound.ts';

export type Phase = 'ready' | 'typing' | 'done';

export interface Listeners {
    onPhase: (phase: Phase) => void;
    onLeft: (seconds: number) => void;
    onResult: (score: Score | null) => void;
    onAway: (away: boolean) => void;
    onCaps: (on: boolean) => void;
}

// The field always starts with this, so deleting in an empty word still changes something we can see.
const PAD = ' ';

export const createSession = (stage: HTMLElement, field: HTMLTextAreaElement, tell: Listeners) => {
    const machine = createMachine(stage);
    const sound = createSound();
    const page = document.documentElement;
    const touch = window.matchMedia('(pointer: coarse)');
    const listening = new AbortController();
    const { signal } = listening;

    let style: WordStyle = { punctuation: false, numbers: false };
    let test = createTest(style);
    let phase: Phase = 'ready';
    let limit = 30;
    let clock = 0;
    let awayTimer = 0;
    let doneAt = 0;

    const enter = (next: Phase) => {
        phase = next;
        tell.onPhase(next);
    };
    const setCalm = (on: boolean) => page.toggleAttribute('data-clack-calm', on);
    const focus = () => field.focus({ preventScroll: true });
    const syncField = () => {
        const want = PAD + test.typed[test.at];
        if (field.value !== want) field.value = want; // left alone when equal: a phone keyboard may be composing in it
    };

    const restart = () => {
        window.clearInterval(clock);
        test = createTest(style);
        tell.onResult(null);
        tell.onLeft(limit);
        enter('ready');
        setCalm(false);
        machine.show(test);
        syncField();
        focus();
    };

    const finish = () => {
        window.clearInterval(clock);
        doneAt = performance.now();
        setCalm(false);
        tell.onLeft(0);
        tell.onResult(scoreTest(test, limit));
        enter('done');
        sound.play('bell');
        if (touch.matches) field.blur(); // puts the phone keyboard away, so the results get the whole screen
    };

    // The last key presses can land after the time is up: on the paper, or on the buttons that a closing phone keyboard
    // uncovers. They must not wipe the results.
    const justDone = () => phase === 'done' && performance.now() - doneAt < 800;

    const elapsed = (now: number) => (test.startedAt === null ? 0 : (now - test.startedAt) / 1000);

    // --- key strokes --------------------------------------------------------------------------------------------

    const strikeLetter = (letter: string, now: number) => {
        const right = typeLetter(test, letter, now);
        if (right === null) return;
        machine.update();
        machine.strike();
        if (!right) machine.oops();
        sound.play(right ? 'strike' : 'dull', machine.pan());
    };

    const strikeSpace = (now: number) => {
        const right = typeSpace(test, now);
        if (right === null) return;
        const newLine = machine.update();
        if (newLine) machine.tuck();
        if (!right) machine.oops();
        sound.play(newLine ? 'feed' : 'space', machine.pan());
    };

    const strikeBack = (whole: boolean) => {
        if (!erase(test, whole)) return;
        machine.update();
        machine.oops();
        sound.play('back', machine.pan());
    };

    // Reads the difference between the field and what we already have. Unlike key codes, this also works for phone
    // keyboards, which compose, predict and swipe whole words without ever naming a key.
    const readField = (kind: string, now: number) => {
        const typed = test.typed[test.at];
        const whole = /^delete(Word|SoftLine|HardLine)/.test(kind);
        if (!field.value.startsWith(PAD)) {
            strikeBack(whole || typed.length > 0);
            return;
        }
        const next = field.value.slice(PAD.length);
        let same = 0;
        while (same < typed.length && typed[same] === next[same]) same += 1;
        const gone = typed.length - same;
        const added = next.slice(same);
        if (gone && added) {
            // The keyboard "corrected" the word. Keep what was really typed, and only accept the space after it.
            if (/\s$/.test(added)) strikeSpace(now);
        } else if (gone) {
            if (whole) strikeBack(true);
            else for (let i = 0; i < gone; i += 1) strikeBack(false);
        } else {
            [...added].forEach((letter) => (/\s/.test(letter) ? strikeSpace(now) : strikeLetter(letter, now)));
        }
    };

    const onInput = (event: Event) => {
        const now = performance.now();
        sound.wake();
        if (phase === 'typing' && elapsed(now) >= limit) finish();
        if (phase !== 'done') readField((event as InputEvent).inputType ?? '', now);
        syncField();
        if (phase === 'ready' && test.startedAt !== null) {
            enter('typing');
            clock = window.setInterval(() => {
                const gone = elapsed(performance.now());
                if (gone >= limit) finish();
                else tell.onLeft(Math.ceil(limit - gone));
            }, 100);
        }
        if (phase === 'typing') setCalm(true);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        sound.wake();
        tell.onCaps(event.getModifierState('CapsLock'));
        if (event.key === 'Escape') {
            event.preventDefault();
            restart();
            return;
        }
        const command = event.ctrlKey || event.metaKey;
        const character = event.key.length === 1;
        if (event.target !== field) {
            // Typing always reaches the paper; only space stays with a button that has the focus.
            const onButton = event.target instanceof Element && event.target.closest('button') !== null;
            if (character && !command && !event.altKey && !(onButton && event.key === ' ')) focus();
            return;
        }
        if (event.isComposing) return;
        const held = event.repeat && character;
        const moves = /^(Arrow|Home|End|Page|Enter)/.test(event.key);
        const edits = command && /^[avxyz]$/i.test(event.key);
        if (held || moves || edits) event.preventDefault();
        if (event.key === 'Enter' && phase === 'done' && !justDone()) restart();
    };

    // --- focus and screen size ----------------------------------------------------------------------------------

    const onClick = (event: MouseEvent) => {
        if (justDone()) {
            event.stopPropagation();
            return;
        }
        setCalm(false);
        sound.wake();
        if (event.target instanceof Element && event.target.closest('.clack-pill')) return;
        if (phase === 'done') restart();
        else focus();
    };

    const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && Math.abs(event.movementX) + Math.abs(event.movementY) > 3) setCalm(false);
    };

    const onBlur = () => {
        window.clearTimeout(awayTimer);
        awayTimer = window.setTimeout(() => tell.onAway(phase === 'typing'), 1000);
    };

    const onFocus = () => {
        window.clearTimeout(awayTimer);
        tell.onAway(false);
        field.setSelectionRange(field.value.length, field.value.length);
    };

    // A phone keyboard shrinks only the visual viewport, so the stage is sized from that instead of from CSS units.
    const view = window.visualViewport;
    const fit = () => {
        if (view && view.scale > 1.01) return; // zoomed in by hand
        stage.style.setProperty('--view', `${Math.round(view ? view.height : window.innerHeight)}px`);
        if (document.activeElement === field) window.scrollTo(0, 0);
    };

    const sizes = new ResizeObserver(() => {
        if (phase === 'done') machine.refit();
        else machine.show(test);
    });

    fit();
    machine.show(test);
    syncField();
    sizes.observe(stage);
    if (!touch.matches) focus();
    const preparing = window.setTimeout(sound.open, 300);

    field.addEventListener('input', onInput, { signal });
    field.addEventListener('blur', onBlur, { signal });
    field.addEventListener('focus', onFocus, { signal });
    ['paste', 'cut', 'drop'].forEach((name) => field.addEventListener(name, (event) => event.preventDefault(), { signal }));
    document.addEventListener('keydown', onKeyDown, { signal });
    document.addEventListener('pointermove', onPointerMove, { signal });
    stage.addEventListener('mousedown', (event) => event.preventDefault(), { signal }); // keeps the field focused
    stage.addEventListener('click', onClick, { signal, capture: true }); // before the buttons get it
    (view ?? window).addEventListener('resize', fit, { signal });

    return {
        restart,
        setLimit: (seconds: number) => {
            if (seconds === limit) return;
            limit = seconds;
            restart();
        },
        setStyle: (next: WordStyle) => {
            if (next.punctuation === style.punctuation && next.numbers === style.numbers) return;
            style = next;
            restart();
        },
        setMuted: sound.setMuted,
        lampClick: () => {
            sound.wake();
            sound.play('lamp');
        },
        report: () => machine.report([...stage.querySelectorAll<HTMLElement>('.clack-report p')], () => sound.play('strike', machine.pan())),
        end: () => {
            listening.abort();
            sizes.disconnect();
            machine.end();
            sound.close();
            window.clearInterval(clock);
            window.clearTimeout(awayTimer);
            window.clearTimeout(preparing);
            setCalm(false);
        },
    };
};
