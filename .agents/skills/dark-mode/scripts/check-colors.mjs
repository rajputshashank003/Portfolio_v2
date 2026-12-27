// Reads the source for colours that would go wrong at night. Takes a second and needs no browser.
//   node .agents/skills/dark-mode/scripts/check-colors.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');

const LEFT_OUT = [
    /^src\/theme\//,
    /^src\/screens\/Clack\/|\/clackTeaser\.css$/, // colours of their own, checked by Clack's skill
    /^src\/components\/FeedbackForm\.tsx$/, // not used: the site shows the published package
];

// Right as they are: file, what is found there, how often, why. The numbers must match, so the list stays true.
const FINE = [
    ['src/components/Svgs.tsx', 'white', 2, 'the X logo, on a tile that is dark by day and night'],
    ['src/components/Header.tsx', '#d0405a', 1, 'the "new" mark next to Clack'],
    ['src/components/SmMenu.tsx', '#efcbe4', 1, 'the "new" mark next to Clack'],
    ['src/components/SmMenu.tsx', '#3b2037', 1, 'the "new" mark next to Clack'],
    ['src/components/SmMenu.tsx', '#0009', 1, 'the shadow under the phone menu, at night only'],
    ['src/components/utils.tsx', 'black', 2, 'text of a code sample'],
    ['src/components/utils.tsx', 'white', 1, 'text of a code sample'],
    ['src/components/utils.tsx', 'data-theme', 1, 'the feedback box keeps its day colours'],
    ['src/screens/Portfolio/Components/ProjectBox.tsx', '#71717A', 1, 'a shadow by day only'],
    ['src/screens/Portfolio/Components/Projects.tsx', 'dark:bg-zinc-900', 1, 'light on purpose: a logo drawn for white paper'],
    ['src/screens/Portfolio/Components/TechStack.tsx', '#fff', 4, 'stop colours of an icon'],
];

const themeCss = read('src/theme/theme.css');
const night = themeCss.match(/\[data-theme='dark'\] \{([^}]+)\}/)[1];
const nightSteps = new Set([...night.matchAll(/--color-([a-z]+-\d+):/g)].map(([, step]) => step));

const GREYS = 'slate|gray|zinc|neutral|stone';
const FAMILY = `${GREYS}|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose`;
const CLASS = /^!?-?(bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|shadow|fill|stroke|from|via|to|divide|placeholder|caret|accent|decoration)-([a-z]+(?:-[a-z]+)*(?:-\d+)?)(?:\/([\d.]+))?!?$/;
const HARD_CODED = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\da-z])|\b(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/gi;
const NAMED = /(?:color|background|fill|stroke|border|outline|shadow|--[\w-]+)[\w-]*\s*[=:,][^;"'`]*["'`]?[^;"'`]*?(?<![\w-])(black|white|red|green|blue|gr[ae]y|orange|yellow|pink|purple)(?![\w-])/gi;
const ELSEWHERE = /^(background|foreground|border|ring|card|popover|primary|secondary|muted|accent|destructive|input|edge|[a-z]+-foreground)$/;
const DARK_BY_DAY = new RegExp(`^(black|(${GREYS})-(700|800|900|950))$`);
const DARK_SHADOW = new RegExp(`^(black|(${GREYS})-[4-9]\\d+)$`);
const LIGHT_BY_DAY = new RegExp(`^(white|(${GREYS})-(50|100|200|300))$`);
const NO_NIGHT = 'has no night value: use a step that has one, or add it to theme.css';

const problemsIn = (line) => {
    const found = [];
    for (const [value] of line.matchAll(HARD_CODED)) found.push([value, 'hard-coded, so it stays the same at night: use a class, var(--color-…) or currentColor']);
    for (const [, value] of line.matchAll(NAMED)) found.push([value, 'hard-coded, so it stays the same at night: use a class, var(--color-…) or currentColor']);
    for (const [, step] of line.matchAll(/--color-([a-z]+-\d+)/g)) if (!nightSteps.has(step)) found.push([`--color-${step}`, NO_NIGHT]);
    for (const [value] of line.matchAll(/prefers-color-scheme|data-theme|dataset\.theme|\.dark\b/g)) found.push([value, 'only src/theme decides between day and night: use dark: or useTheme()']);
    if (/\bbg-tile\b/.test(line) && /\btext-white\b/.test(line) && !line.includes('dark:text-black')) found.push(['text-white', 'nearly black on a tile at night: add dark:text-black']);
    for (const [value] of line.matchAll(/\bbg-(?:black|[a-z]+-[789]\d+)\/\[[^\]]+\]/g)) if (!line.includes('dark:bg-')) found.push([value, 'a light veil at night: add a dark: class next to it']);
    for (const word of line.split(/[\s"'`{}]+/)) {
        const variants = word.split(':');
        const [, part, colour, opacity] = variants.pop().match(CLASS) ?? [];
        if (!part) continue;
        const atNight = variants.includes('dark');
        const hasNight = new RegExp(`dark:(?:[\\w-]+:)*${part}-`).test(line);
        const surface = /^(bg|from|via|to|shadow)$/.test(part);
        if (new RegExp(`^(${FAMILY})-\\d+$`).test(colour) && !nightSteps.has(colour) && !hasNight) found.push([word, `${colour} ${NO_NIGHT}`]);
        else if (ELSEWHERE.test(colour)) found.push([word, `there is no colour called "${colour}" here, so the class does nothing`]);
        else if (surface && !atNight && !hasNight && ((DARK_BY_DAY.test(colour) && opacity > 10) || (part === 'shadow' && DARK_SHADOW.test(colour)))) found.push([word, 'a light veil at night: the steps change sides, so add a dark: class next to it']);
        else if (atNight && part !== 'text' && DARK_BY_DAY.test(colour)) found.push([word, 'nearly white at night: the steps change sides, so a dark surface is white, zinc-50 or zinc-100']);
        else if (atNight && part === 'text' && LIGHT_BY_DAY.test(colour)) found.push([word, 'nearly black at night: the steps change sides, so light text is black or zinc-950']);
    }
    return found;
};

// The rules are tried on a mistake each before they judge the project.
const unused = FAMILY.split('|').map((family) => `${family}-50`).find((step) => !nightSteps.has(step));
for (const mistake of [
    `bg-${unused}`, `md:hover:text-${unused}`, 'bg-[#f5f5f5]', '_#f3f3f3_0px', "color: 'black'", 'fill="white"', 'background: white;', 'border: 1px solid black',
    "color: 'var(--nav, black)'", `var(--color-${unused})`, 'bg-black/40', 'bg-zinc-950/50', 'bg-black/[.4]', 'shadow-zinc-800', 'shadow-zinc-400', 'dark:bg-zinc-900', 'dark:md:text-white',
    'dark:text-zinc-300', 'bg-tile text-white', 'border-foreground bg-background', 'text-muted-foreground', 'border-border', '@media (prefers-color-scheme: dark)', '.dark .card',
]) if (!problemsIn(mistake).length) throw new Error(`the check no longer notices ${mistake}`);
for (const right of [
    'bg-white text-zinc-950 border-neutral-200', 'bg-black/20 dark:bg-white/60', 'bg-white/80', 'hover:bg-zinc-950/5', 'hover:bg-zinc-100 dark:hover:bg-zinc-200', `hover:bg-${unused} dark:hover:bg-zinc-200`,
    'text-center border-b-1 bg-tile', 'bg-tile text-white dark:text-black', 'href="#contact"', "color: 'var(--color-black)'", 'white-space: nowrap',
]) if (problemsIn(right).length) throw new Error(`the check wrongly reports ${right}: ${problemsIn(right)}`);

const files = readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(tsx?|css)$/.test(entry.name))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((path) => !LEFT_OUT.some((own) => own.test(path)));
const known = FINE.map(() => 0);
const failures = [];

for (const file of files) {
    read(file).split('\n').forEach((line, i) => {
        for (const [found, why] of problemsIn(line)) {
            const entry = FINE.findIndex(([path, value, times], at) => path === file && value === found && known[at] < times);
            if (entry >= 0) known[entry] += 1;
            else failures.push(`${file}:${i + 1}  ${found}  ${why}`);
        }
    });
}
FINE.forEach(([file, value, times], i) => {
    if (known[i] < times) failures.push(`${file}  ${value}  is there ${known[i]} times, not ${times}: correct the list in check-colors.mjs`);
});

const page = night.match(/--color-white: (#\w+)/)[1];
for (const file of ['index.html', 'src/theme/theme.ts']) {
    if (!read(file).includes(`'${page}'`)) failures.push(`${file}  the browser bar at night is not ${page}, the page colour in theme.css`);
}
if (read('.agents/skills/dark-mode/SKILL.md') !== read('.claude/skills/dark-mode/SKILL.md')) failures.push('.claude/skills/dark-mode/SKILL.md  differs from the one in .agents: copy it again');
if (files.length < 20 || nightSteps.size < 20) failures.push(`only ${files.length} files and ${nightSteps.size} night colours were read: something moved`);

for (const failure of failures) console.log(`FAIL  ${failure}`);
console.log(failures.length ? `\n${failures.length} to fix` : `ok  ${files.length} files, every colour has a night (${nightSteps.size} steps, ${FINE.length} known exceptions)`);
process.exitCode = failures.length ? 1 : 0;
