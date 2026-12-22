// Checks the typing-test rules without a browser. Needs Node 22.18 or newer (it reads the TypeScript files directly).
//   node .agents/skills/clack-typing-test/scripts/check-rules.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTest, erase, scoreTest, typeLetter, typeSpace, wrapWords } from '../../../../src/screens/Clack/engine.ts';
import { WORDS } from '../../../../src/screens/Clack/words.ts';

let passed = 0;
const check = (name, run) => {
    run();
    passed += 1;
    console.log(`ok  ${name}`);
};
const type = (test, keys, now = 0) => [...keys].map((key) => (key === ' ' ? typeSpace(test, now) : typeLetter(test, key, now)));
const fresh = (...words) => createTest(undefined, [...words, ...WORDS]);

// Counts are correct / incorrect / extra / missed, then every character left on the paper.
for (const [keys, counts, kept] of [
    ['the ', [4, 0, 0, 0], 4],
    ['teh ', [0, 3, 0, 0], 4],
    ['thee ', [0, 1, 1, 0], 5],
    ['th ', [0, 1, 0, 1], 3],
    ['t ', [0, 1, 0, 2], 2],
    ['th', [2, 0, 0, 0], 2],
    ['the', [3, 0, 0, 0], 3],
    ['tg', [0, 1, 0, 0], 2],
    ['thee', [0, 0, 1, 0], 4],
]) {
    check(`typing "${keys}" for "the" counts ${counts.join('/')}`, () => {
        const test = fresh('the');
        type(test, keys);
        const score = scoreTest(test, 12); // over 12 seconds one character is exactly 1 wpm
        assert.deepEqual([score.correct, score.incorrect, score.extra, score.missed], counts);
        assert.equal(score.wpm, counts[0]);
        assert.equal(score.raw, kept);
    });
}

check('space and backspace before the first letter do nothing and do not start the clock', () => {
    const test = fresh('the');
    assert.equal(typeSpace(test, 5), null);
    assert.equal(erase(test), false);
    assert.deepEqual([test.startedAt, test.at, test.right, test.wrong], [null, 0, 0, 0]);
    typeLetter(test, 'x', 7);
    assert.equal(test.startedAt, 7);
});

check('fixing a mistake restores speed but not accuracy', () => {
    const test = fresh('the');
    type(test, 'tx');
    erase(test);
    type(test, 'he ');
    const score = scoreTest(test, 12);
    assert.equal(score.wpm, 4);
    assert.equal(score.accuracy, 80); // 4 right presses out of 5
});

check('backspace steps back into a wrong word only', () => {
    const test = fresh('the', 'cat', 'sat');
    type(test, 'the ');
    assert.equal(erase(test), false);
    type(test, 'cta ');
    assert.equal(erase(test), true);
    assert.deepEqual([test.at, test.typed], [1, ['the', 'cta']]);
    assert.equal(erase(test, true), true);
    assert.deepEqual(test.typed, ['the', '']);
    assert.equal(erase(test, true), false);
});

check('delete-word from an empty word clears the wrong word before it', () => {
    const test = fresh('the', 'cat');
    type(test, 'teh ');
    assert.equal(erase(test, true), true);
    assert.deepEqual([test.at, test.typed], [0, ['']]);
});

check('extra letters stop at 20', () => {
    const test = fresh('the');
    type(test, `the${'x'.repeat(30)}`);
    assert.equal(test.typed[0].length, 23);
    assert.equal(test.wrong, 20);
});

check('consistency is 100 for an even pace and drops with an uneven one', () => {
    const steady = fresh('a');
    steady.perSecond = Array(10).fill(5);
    assert.equal(scoreTest(steady, 10).consistency, 100);
    const uneven = fresh('a');
    uneven.perSecond = [4, 6, 4, 6, 4, 6, 4, 6, 4, 6]; // spread of 0.2
    assert.ok(Math.abs(scoreTest(uneven, 10).consistency - 80) < 0.1);
});

check('lines never break a word or run past the edge, and keep their place as words are added', () => {
    const words = createTest().words;
    for (const cols of [20, 26, 29, 44, 50]) {
        const spots = wrapWords(words, cols);
        spots.forEach((spot, i) => assert.ok(spot.col + words[i].length <= cols));
        assert.deepEqual(wrapWords([...words, 'more', 'words'], cols).slice(0, words.length), spots);
    }
});

check('words are plain lower case, not repeated in the list, and never the same within three', () => {
    assert.ok(WORDS.every((word) => /^[a-z]+$/.test(word)));
    assert.equal(new Set(WORDS).size, WORDS.length);
    const { words } = createTest();
    words.forEach((word, i) => assert.ok(word !== words[i + 1] && word !== words[i + 2]));
});

check('punctuation makes sentences, numbers mix in, and both only with letters a phone keyboard has', () => {
    const { words } = createTest({ punctuation: true, numbers: true });
    const { words: numbered } = createTest({ punctuation: false, numbers: true });
    words.forEach((word, i) => {
        assert.match(word, /^([A-Za-z][a-z]*|\d{1,4})[.,?!]?$/);
        const starts = i === 0 || /[.?!]$/.test(words[i - 1]);
        if (/^[A-Za-z]/.test(word)) assert.equal(/^[A-Z]/.test(word), starts);
    });
    assert.ok(words.some((word) => /[.,?!]$/.test(word)));
    numbered.forEach((word) => assert.match(word, /^([a-z]+|\d{1,4})$/));
    assert.ok(numbered.some((word) => /^\d/.test(word)));
});

check('words added later keep the chosen style', () => {
    const test = createTest({ punctuation: false, numbers: true });
    const before = test.words.length;
    for (let i = 0; i < 100; i += 1) type(test, 'x ');
    assert.ok(test.words.length > before && test.words.slice(before).some((word) => /^\d/.test(word)));
});

check('both copies of the skill are the same', () => {
    const read = (folder) => readFileSync(new URL(`../../../../${folder}/skills/clack-typing-test/SKILL.md`, import.meta.url), 'utf8');
    assert.equal(read('.agents'), read('.claude'));
});

console.log(`\n${passed} checks passed`);
