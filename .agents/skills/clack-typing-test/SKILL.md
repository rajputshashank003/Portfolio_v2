---
name: clack-typing-test
description: Maintain Clack, the typewriter typing speed test at /clack in this portfolio (src/screens/Clack). Use when fixing a bug on that page, changing its look, paper colours, settings menu, lamp, blinking lights, sounds, words, time limits or scoring, or when a change to the shared header, footer, phone menu, or routes could affect it. For day and night on the rest of the site use dark-mode.
---

# Clack typing test

Start with `src/screens/Clack/README.md`. It explains how the page works, what was measured from the reference recordings, and why things are as they are. This file covers how to work on it safely.

## Run it

```bash
npm ci --legacy-peer-deps
npm run dev
```

Then open `http://localhost:5173/clack`. Plain `npm ci` fails, because the lock file is out of step with `package.json`. That was so before this page existed.

## Check it

```bash
npx tsc -b && npx eslint src/screens/Clack
node .agents/skills/clack-typing-test/scripts/check-rules.mjs
npm run build && npm run preview -- --strictPort
node .agents/skills/clack-typing-test/scripts/check-page.mjs
```

Run the last one in a second terminal while the preview is up. It takes about 45 seconds and drives a hidden Chrome. Add an address and part of a name to run one check only: `check-page.mjs http://localhost:4173 phone`.

`npm run lint` lists about 50 older problems elsewhere in the project. None of them should be in `src/screens/Clack`.

The scripts cannot judge looks or sound. Also look at the page at 1440 × 900, 390 × 844 and 390 × 480 (a phone with its keyboard open), by day and by night, and switch the lamp both ways.

## Rules that must hold

1. **Clack's styles stay on this page.** Every rule in `clack.css` starts with `.clack` or `html[data-clack…]`, and `useClack.tsx` removes those attributes on the way out. Day and night themselves belong to the whole site: they come from `src/theme`, which has its own skill, `dark-mode`.
2. **A key press does not render React.** `session.ts` tells React only about the phase, the seconds left, the result, focus and caps lock.
3. **Only `transform` and `opacity` move** while someone types.
4. **Read the text field, not key codes.** Phone keyboards do not send usable ones.
5. **Lines never shift while typing.** Extra letters go into the gap after the word.
6. **`engine.ts` and `words.ts` stay free of React and the DOM**, and import with the `.ts` ending, so Node can run them.
7. **All three button rows keep working.** `CONTROLS` in `Clack.tsx` switches between `v1`, `v2` and `v3`; the owner asked to keep the older ones. The scripts check `v3` only, so try the others by hand after changing a menu.
8. **Copy nothing from Monkeytype.** It is under the GPL. Its behaviour is fine to follow; its code, words and sounds are not.

## When something is wrong

| What you see | Where to look |
|---|---|
| Letters doubled, lost or swapped on a phone | `readField` and `syncField` in `session.ts`. The field holds one space and the typed part of the word. Writing to it when it already matches breaks the keyboard's composition. |
| The keyboard covers the words, or the page jumps | `fit` in `session.ts`, then `measure` and `setRod` in `machine.ts` |
| Results vanish as soon as they appear on a phone | `justDone` in `session.ts` |
| Closing a menu starts a new test | the click listener in `components/usePopup.tsx` |
| The settings menu is cut off or has the wrong height | `--tall`, which `components/SettingsMenu.tsx` measures from the view that shows |
| Black or see-through around the paper by day | the background of `html[data-clack]` in `clack.css`, which covers the site's own |
| A paper has a wrong or missing colour | its block at the top of `clack.css`; each needs all nine values |
| Another page or its header has Clack's colours | the clean-up in `useNight` in `useClack.tsx` |
| The lamp and the switch in the header disagree | both must read `useTheme()` and call `toggleTheme()` from `src/theme/theme.ts` |
| `Invalid array length` after leaving the page | The session must start and end in a layout effect (`useClack.tsx`). Otherwise its size observer still sees the paper after it is removed. |
| Header colours wrong at night | the `--color-…` list near the end of `clack.css`. A colour that is not in it has the site's night value. |
| Stutter while typing | new React state in a `session.ts` listener, or `machine.ts` changing something other than `transform` and `opacity`. Run the `smoothness` check. |
| A hitch at the first key | `open` in `sound.ts` must run after the page loads, not at the first key |
| No sound | `clack-sound` in localStorage, then whether `wake` in `sound.ts` runs on a tap or key press |
| Words hard to read at night | the two prints in `components/Machine.tsx`: one under the beam, one over it. `set` in `machine.ts` hides the lower letter once it is typed. |
| Letters look hollow on a Mac | `-webkit-font-smoothing` on `.clack` |
| Numbers sit too high in the buttons | `--digits` in `clack.css`. The typeface sits high on its line, so set it again if the font changes. |
| Wrong speed or accuracy | `scoreTest` in `engine.ts`. Add the case to `check-rules.mjs` first. |

## Common changes

- **Name:** the route in `ScreenRoutes.tsx`, `clack` in `ScreensOptions` (`src/components/utils.tsx`; the header shows this text and links to it), the entry in `SmMenu.tsx`, and the heading in `Clack.tsx`.
- **Time limits:** `LIMITS` in `engine.ts`. The default is in `useClack.tsx`.
- **Words:** `words.ts`. Lower case a to z, each word once; `check-rules.mjs` checks it.
- **A new paper:** its name in `papers.ts` and a block with the same nine values at the top of `clack.css`. The menu shows six in a row; for more, change `.clack-sheets` and the count in `check-page.mjs`, which also checks the contrast.
- **A new setting:** state and `remember` in `useClack.tsx`, then a `SwitchRow` in `components/SettingsMenu.tsx`.
- **Punctuation and numbers:** `dress` in `engine.ts`.
- **Blinking:** `clack-chase` in `clack.css`. Keep each light under three flashes a second.
- **Motion:** the constants at the top of `machine.ts`.

## Before you finish

- Add a check for the bug you fixed to the script that could have caught it.
- Update the README if a rule, a measurement or a reason changed, or if you tested something it lists as not checked.
- Copy this file to `.claude/skills/clack-typing-test/SKILL.md`. Both must be the same, and `check-rules.mjs` compares them.
- Start branch names with `feat-`, and commit with the git identity set in this repository, without extra trailers.
