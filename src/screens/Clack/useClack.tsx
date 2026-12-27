import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toggleTheme, useTheme } from '../../theme/theme.ts';
import { LIMITS, type Score, type WordStyle } from './engine.ts';
import { PAPERS, type Paper } from './papers.ts';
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

// Day and night come from the site's theme. This marks them on <html> for the page's own dusk and dawn, and leaving the
// page removes every trace.
const useNight = (lamp: boolean) => {
    const opening = useRef(true);

    useLayoutEffect(() => {
        const print = matchMedia('print');
        const mark = () => {
            document.documentElement.dataset.clack = lamp && !print.matches ? 'night' : 'day';
        };
        mark();
        print.addEventListener('change', mark);
        return () => print.removeEventListener('change', mark);
    }, [lamp]);

    useLayoutEffect(() => {
        const page = document.documentElement;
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

// The paper is set on <html> as well, because the header takes the tint of the page.
const usePaper = (paper: Paper, tint: boolean) => {
    useLayoutEffect(() => {
        const page = document.documentElement;
        page.dataset.clackPaper = paper;
        page.toggleAttribute('data-clack-tint', tint);
        return () => {
            delete page.dataset.clackPaper;
            delete page.dataset.clackTint;
        };
    }, [paper, tint]);
};

// Without the settings menu there is no way to change the paper and the words, so both stay as they are at first.
export const useClack = (withSettings: boolean) => {
    const stage = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);
    const session = useRef<ReturnType<typeof createSession> | null>(null);

    const [phase, setPhase] = useState<Phase>('ready');
    const [limit, setLimit] = useState(() => LIMITS.find((seconds) => `${seconds}` === recall('limit')) ?? 30);
    const [left, setLeft] = useState(limit);
    const [result, setResult] = useState<Score | null>(null);
    const [away, setAway] = useState(false);
    const [caps, setCaps] = useState(false);
    const lamp = useTheme() === 'dark';
    const [blink, setBlink] = useState(() => recall('blink') === 'on');
    const [muted, setMuted] = useState(() => recall('sound') === 'off');

    const [paper, setPaper] = useState<Paper>(() => PAPERS.find((name) => withSettings && name === recall('paper')) ?? 'pink');
    const [tint, setTint] = useState(() => withSettings && recall('tint') === 'on');
    const [style, setStyle] = useState<WordStyle>(() => ({
        punctuation: withSettings && recall('punctuation') === 'on',
        numbers: withSettings && recall('numbers') === 'on',
    }));

    useNight(lamp);
    usePaper(paper, tint);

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

    useEffect(() => session.current?.setStyle(style), [style]);

    useEffect(() => {
        session.current?.setMuted(muted);
        remember('sound', muted ? 'off' : 'on');
    }, [muted]);

    useEffect(() => remember('blink', blink ? 'on' : 'off'), [blink]);

    useEffect(() => {
        if (!withSettings) return;
        remember('paper', paper);
        remember('tint', tint ? 'on' : 'off');
        remember('punctuation', style.punctuation ? 'on' : 'off');
        remember('numbers', style.numbers ? 'on' : 'off');
    }, [withSettings, paper, tint, style]);

    useEffect(() => {
        if (result) session.current?.report();
    }, [result]);

    return {
        stage, field, phase, limit, left, result, away, caps, lamp, blink, muted, paper, tint, style, setPaper, setStyle,
        chooseLimit: (seconds: number) => {
            if (seconds === limit) session.current?.restart();
            else setLimit(seconds);
        },
        restart: () => session.current?.restart(),
        toggleLamp: () => {
            session.current?.lampClick();
            toggleTheme();
        },
        toggleBlink: () => {
            session.current?.lampClick();
            setBlink((on) => !on);
        },
        toggleTint: () => setTint((on) => !on),
        toggleSound: () => setMuted((off) => !off),
    };
};
