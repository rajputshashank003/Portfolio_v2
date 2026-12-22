// The rules of the typing test. No React and no DOM in here, so they can be checked on their own:
//   node .agents/skills/clack-typing-test/scripts/check-rules.mjs
import { WORDS } from './words.ts';

export const LIMITS = [15, 30, 60];
const MAX_EXTRA = 20; // letters accepted past the end of a word
const AHEAD = 80; // words kept ready after the current one

// What is mixed into the plain words.
export interface WordStyle {
    punctuation: boolean;
    numbers: boolean;
}
const PLAIN: WordStyle = { punctuation: false, numbers: false };

export interface Test {
    style: WordStyle;
    words: string[];
    typed: string[]; // what was typed for each word, the current word last
    at: number; // index of the current word
    right: number; // character presses, judged once and never taken back
    wrong: number;
    startedAt: number | null; // set by the first letter
    perSecond: number[]; // characters typed in each second
}

export interface Score {
    wpm: number;
    raw: number;
    accuracy: number;
    consistency: number;
    correct: number;
    incorrect: number;
    extra: number;
    missed: number;
}

export interface Spot {
    line: number;
    col: number;
}

// Sentences start with a capital and have at least two words. No quotes or apostrophes: phone keyboards bend them.
const dress = (word: string, before: string | undefined, style: WordStyle) => {
    const starts = before === undefined || /[.?!]$/.test(before);
    let next = word;
    if (style.numbers && Math.random() < 0.12) next = `${Math.floor(Math.random() * 10 ** (1 + Math.floor(Math.random() * 4)))}`;
    if (!style.punctuation) return next;
    if (starts) return next[0].toUpperCase() + next.slice(1);
    const luck = Math.random();
    const mark = luck < 0.1 ? '.' : luck < 0.17 ? ',' : luck < 0.19 ? '?' : luck < 0.2 ? '!' : '';
    return next + mark;
};

const bare = (word?: string) => word?.toLowerCase().replace(/[.,?!]$/, '');

const addWords = (words: string[], count: number, style: WordStyle) => {
    const target = words.length + count;
    while (words.length < target) {
        const word = WORDS[Math.floor(Math.random() * WORDS.length)];
        if (word === bare(words[words.length - 1]) || word === bare(words[words.length - 2])) continue;
        words.push(dress(word, words[words.length - 1], style));
    }
    return words;
};

export const createTest = (style = PLAIN, words = addWords([], AHEAD * 2, style)): Test => ({
    style,
    words,
    typed: [''],
    at: 0,
    right: 0,
    wrong: 0,
    startedAt: null,
    perSecond: [],
});

const press = (test: Test, ok: boolean, now: number) => {
    if (test.startedAt === null) test.startedAt = now;
    if (ok) test.right += 1;
    else test.wrong += 1;
    const second = Math.floor((now - test.startedAt) / 1000);
    test.perSecond[second] = (test.perSecond[second] || 0) + 1;
    return ok;
};

// Both return whether the key was right, or null when it was ignored.
export const typeLetter = (test: Test, letter: string, now: number): boolean | null => {
    const word = test.words[test.at];
    const typed = test.typed[test.at];
    if (typed.length >= word.length + MAX_EXTRA) return null;
    test.typed[test.at] = typed + letter;
    return press(test, word[typed.length] === letter, now);
};

export const typeSpace = (test: Test, now: number): boolean | null => {
    const typed = test.typed[test.at];
    if (!typed) return null;
    const ok = press(test, typed.length === test.words[test.at].length, now);
    test.at += 1;
    test.typed[test.at] = '';
    if (test.words.length - test.at < AHEAD) addWords(test.words, AHEAD, test.style);
    return ok;
};

// Deletes a letter, or the whole word. From an empty word it steps back, but only into a word with a mistake in it.
export const erase = (test: Test, whole = false): boolean => {
    if (test.typed[test.at]) {
        test.typed[test.at] = whole ? '' : test.typed[test.at].slice(0, -1);
        return true;
    }
    const before = test.at - 1;
    if (before < 0 || test.typed[before] === test.words[before]) return false;
    test.typed.pop();
    test.at = before;
    if (whole) test.typed[before] = '';
    return true;
};

const steadiness = (test: Test, seconds: number) => {
    const speeds = Array.from({ length: seconds }, (_, i) => (test.perSecond[i] || 0) * 12);
    const mean = speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length;
    if (!mean) return 0;
    const spread = Math.sqrt(speeds.reduce((sum, speed) => sum + (speed - mean) ** 2, 0) / speeds.length) / mean;
    return 100 * (1 - Math.tanh(spread + spread ** 3 / 3 + spread ** 5 / 5));
};

// Only fully correct words, with the space after them, earn speed. An unfinished last word counts while it is right.
export const scoreTest = (test: Test, seconds: number): Score => {
    let kept = 0;
    let correct = 0;
    let incorrect = 0;
    let extra = 0;
    let missed = 0;
    test.typed.forEach((typed, i) => {
        const word = test.words[i];
        const finished = i < test.at;
        const length = typed.length + (finished ? 1 : 0);
        kept += length;
        if (finished ? typed === word : word.startsWith(typed)) {
            correct += length;
            return;
        }
        for (let n = 0; n < Math.min(typed.length, word.length); n += 1) if (typed[n] !== word[n]) incorrect += 1;
        extra += Math.max(0, typed.length - word.length);
        if (finished) {
            incorrect += 1; // the space that ended a wrong word
            missed += Math.max(0, word.length - typed.length);
        }
    });
    const presses = test.right + test.wrong;
    return {
        wpm: (correct * 12) / seconds,
        raw: (kept * 12) / seconds,
        accuracy: presses ? (test.right / presses) * 100 : 0,
        consistency: steadiness(test, seconds),
        correct,
        incorrect,
        extra,
        missed,
    };
};

// Where each word sits on the paper. Lines never reflow while typing: extra letters are struck over the gap instead.
export const wrapWords = (words: string[], cols: number): Spot[] => {
    let line = 0;
    let col = 0;
    return words.map((word) => {
        if (col > 0 && col + word.length > cols) {
            line += 1;
            col = 0;
        }
        const spot = { line, col };
        col += word.length + 1;
        return spot;
    });
};
