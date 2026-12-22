import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LIMITS, type Score } from './engine.ts';
import { createSession, type Phase } from './session.ts';

// Storage can be blocked (private windows), and the page must work without it.
const recall = (name: string) => {
    try {
        return localStorage.getItem(`clack-${name}`);
    } catch {
        return null;
    }
};
const remember = (name: string, value: string) => {
    try {
        localStorage.setItem(`clack-${name}`, value);
    } catch {
        // nothing to do: the choice lasts until the page is closed
    }
};

// Day and night are set on <html>, so the shared header and footer can follow. Leaving the page removes every trace.
const useNight = (lamp: boolean) => {
    const opening = useRef(true);

    useLayoutEffect(() => {
        const page = document.documentElement;
        page.dataset.clack = lamp ? 'night' : 'day';
        remember('lamp', lamp ? 'on' : 'off');
        if (opening.current) {
            opening.current = false;
            return;
        }
        page.dataset.clackSky = 'moving'; // plays dusk or dawn once
        const timer = window.setTimeout(() => delete page.dataset.clackSky, 900);
        return () => window.clearTimeout(timer);
    }, [lamp]);

    useLayoutEffect(() => () => {
        delete document.documentElement.dataset.clack;
        delete document.documentElement.dataset.clackSky;
    }, []);
};

export const useClack = () => {
    const stage = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);
    const session = useRef<ReturnType<typeof createSession> | null>(null);

    const [phase, setPhase] = useState<Phase>('ready');
    const [limit, setLimit] = useState(() => LIMITS.find((seconds) => `${seconds}` === recall('limit')) ?? 30);
    const [left, setLeft] = useState(limit);
    const [result, setResult] = useState<Score | null>(null);
    const [away, setAway] = useState(false);
    const [caps, setCaps] = useState(false);
    const [lamp, setLamp] = useState(() => recall('lamp') === 'on');
    const [blink, setBlink] = useState(() => recall('blink') === 'on');
    const [muted, setMuted] = useState(() => recall('sound') === 'off');

    useNight(lamp);

    // A layout effect, because it ends before the paper is removed. Any later and the session would redraw a paper that
    // has no size anymore.
    useLayoutEffect(() => {
        const current = createSession(stage.current!, field.current!, {
            onPhase: setPhase,
            onLeft: setLeft,
            onResult: setResult,
            onAway: setAway,
            onCaps: setCaps,
        });
        session.current = current;
        return current.end;
    }, []);

    useEffect(() => {
        session.current?.setLimit(limit);
        remember('limit', `${limit}`);
    }, [limit]);

    useEffect(() => {
        session.current?.setMuted(muted);
        remember('sound', muted ? 'off' : 'on');
    }, [muted]);

    useEffect(() => remember('blink', blink ? 'on' : 'off'), [blink]);

    useEffect(() => {
        if (result) session.current?.report();
    }, [result]);

    return {
        stage, field, phase, limit, left, result, away, caps, lamp, blink, muted,
        chooseLimit: (seconds: number) => {
            if (seconds === limit) session.current?.restart();
            else setLimit(seconds);
        },
        restart: () => session.current?.restart(),
        toggleLamp: () => {
            session.current?.lampClick();
            setLamp((on) => !on);
        },
        toggleBlink: () => {
            session.current?.lampClick();
            setBlink((on) => !on);
        },
        toggleSound: () => setMuted((off) => !off),
    };
};
