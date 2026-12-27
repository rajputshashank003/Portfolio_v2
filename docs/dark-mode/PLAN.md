# Dark mode: the plan

Version 3, 27 December 2026. The reviewers were AI agents, each playing one role (design engineer, Figma designer, engineering manager, QA, frontend, backend, founder, AI engineer). No person has reviewed it yet. They read versions 1 and 2; section 11 lists what they changed. Everything below was tried in a working prototype first, so the numbers are measured, not hoped for.

This is a record and is not kept up to date. How it works today is in `src/theme/README.md`.

## 1. The idea

**The site has one lamp.** By day the page is paper white. Press the lamp in the header and the daylight drains into it; a beat of dark, and the typewriter on the home page lights its own lamp. At night a soft light travels with the mouse. Clack already worked like this on its own page. Now the whole site does.

## 2. Done when

Every row is a check a script or a person repeats before the work is called finished.

| # | What must be true | How it is checked | Limit |
|---|---|---|---|
| 1 | Light mode looks exactly as before, apart from the new switch | by hand: 28 pictures (7 pages, 4 sizes), and the open phone menu, opened rows and the form, against pictures of the old code, switch hidden | no pixel off by more than 3 of 255 levels, which is what the old code differs from itself; the random words on `/clack` and pictures still loading do not count. Wanted exception: a phone's browser bar turns from navy to white |
| 2 | Night is readable | contrast of all text and icons, on what is really painted behind them: 7 pages and 11 states (phone menu, form errors, sending, sent, failed, opened rows, feedback box) | text 4.5, icons 3; three named places are exempt (below) |
| 3 | Nothing is left in daylight | same scan: no light surface at night | only small buttons, the "new" chip and pictures; the script fails when a page has no check |
| 4 | The first thing seen is right | arrive from a grey page with the stylesheet 0.7 s late; brightness of every frame | never a frame of the wrong theme, for each mix of system and stored choice |
| 5 | The switch always does what was pressed | real mouse, finger and keys: two presses 40 to 520 ms apart, each held for 80 ms, seven presses in half a second, the menu and a text field pressed while the light moves, Enter and Space, Enter held down | no press lost |
| 6 | One lamp | header, home row, Clack's own lamp, a real second tab, a real way back | always the same; leaving `/clack` leaves nothing behind |
| 7 | Typing on `/clack` survives it | header switch in the middle of a run | no letter lost, the field keeps the focus |
| 8 | It fits | 320, 390, 720 (mouse), 768, 800, 1024, 1440, 2560 px | header height unchanged, no new sideways scrolling, press area at least 44 px where there is room (35 px at 768 to 799) |
| 9 | It is smooth | processor slowed 4 times (laptop) and 6 times (phone); by hand also without a graphics card | starts within 250 ms; draws at least 90% of the frames of the browser's plain fade; the mouse light 50 in a second |
| 10 | It degrades | storage blocked, no View Transitions, broken stored value, reduced motion, print, Windows high contrast | works, no error; print stays light, on `/clack` too; only the typewriter card on the home page prints as it looks |
| 11 | It is small | by hand: compressed build against the old build, no new package | at most 1,536 bytes more script and 1,536 bytes more CSS |
| 12 | It can be maintained | by hand: a fresh AI agent adds a page with tiles, a coloured label and a picture over a dimmed page, without being told about the skill | finds the skill, both scripts pass, right by day and night |
| 13 | The light is there and ends in the lamp | the light is stopped half way, for both lamps and both directions | bright around the lamp, dark farther out |
| 14 | It works in Safari's engine | WebKit on a Mac, by hand: both themes at first paint, both directions, a press while the light moves, `/clack` | same as in Chrome, no error |

Exempt from row 2: the faint caption above the name (`Profile.tsx`, decoration, as faint by day), the feedback box (a published package that keeps its own dark look in both themes), and the typewriter papers. The papers on `/clack` have their check in Clack's skill. On the home page every letter is compared with the pixels around it, on all six papers: night may not fall more than a fifth below day.

Not checked: real phones, Firefox, the Safari app itself, Windows. Worth five minutes by hand: two quick presses, `/clack`, the browser's bar.

## 3. Colours

Not the light palette turned around: each step does the same job at night. Hairlines are exactly as quiet as by day, muted text is easier to read, nothing is pure black or pure white. Tailwind's classes read CSS variables, so new values on `<html>` recolour every component without touching it.

| Step | Used for | Day | on page | Night | on page |
|---|---|---|---|---|---|
| white | the page | `#ffffff` | | `#0a0a0c` | |
| 50 | row under the mouse, chips, code | `#fafafa` | 1.04 | `#111114` | 1.05 |
| 100 | small icon tiles, stages | `#f4f4f5` | 1.10 | `#18181c` | 1.12 |
| 200 | frame lines, chip borders | `#e4e4e7` | 1.27 | `#232328` | 1.26 |
| 300 | stronger borders | `#d4d4d8` | 1.48 | `#313137` | 1.53 |
| 400 | muted text, idle menu | `#9f9fa9` | 2.62 | `#85858f` | 5.42 |
| 500 | secondary text | `#71717b` | 4.83 | `#a1a1aa` | 7.72 |
| 600, 700 | icons, labels | `#52525c`, `#3f3f46` | 7.7, 10.4 | `#b1b1b9`, `#c1c1c9` | 9.3, 11.1 |
| gray 800 | body text | `#1e2939` | 14.7 | `#d2d2d9` | 13.2 |
| 800, 900 | inputs, button hover | `#27272a`, `#18181b` | 14.9, 17.7 | `#dcdce1`, `#e9e9ec` | 14.5, 16.3 |
| 950, black | headings, main button | `#09090b` | 19.9 | `#f4f4f5` | 18.0 |

`neutral` takes the values of `zinc`, so the two greys the site mixes by day are one family at night. Rose and emerald (form errors and success) get night values too.

Only two new colour names: `tile` (logo tiles, which would turn into bright squares) and `lamp` (the orange of the lit switch). The values live in one file, `src/theme/theme.css`.

Pictures get a 1 px inner line, as quiet as the frame lines, and 90% brightness at night: dark screenshots no longer melt into the page, and white ones do not outshine the headings.

## 4. The switch

A desk lamp, the same icon the Clack section already uses. It has its own cell in the header's frame, last on wide screens and left of the menu button on phones. Grey by day (black on phones, like the menu bars), orange when lit, with a small glow that comes when the daylight has arrived in it.

It shows the state, not the target, so there is nothing to misread. For a screen reader it is a button named "Dark mode", pressed or not pressed. It shrinks a little while pressed.

## 5. The light

### 5.1 Between day and night

The bright page is always the layer that moves: it drains into the switch that was pressed, or spreads out from it. 0.55 s, with an edge as soft as a lamp's beam: the light is full inside 40% of its radius and fades to nothing at the rim. The lamp that was pressed changes at once; no other colour fades on its own underneath.

| Situation | What happens |
|---|---|
| Header switch, or the lamp in the Clack section on the home page | the light moves from or to that switch |
| On `/clack` | Clack's own dusk and dawn, nothing on top |
| Reduced motion | the browser's plain fade |
| The system or another tab changes the theme | at once; on `/clack` with its own dusk or dawn |
| Pressed again, or anything else pressed meanwhile | the light jumps to its end and the press counts |
| Scrolled meanwhile | the light jumps to its end, or the still picture would tear from the page |
| Enter held down on the switch | one change, no flicker |
| Browser without View Transitions | at once |

The browser's own bar on phones follows the page: to day at the start, to night when the last light is gone. By day it becomes white; the navy it has now appears nowhere on the site.

### 5.2 With the mouse, at night

A 640 px warm light. It multiplies what is there (`overlay`), so the page stays black (`#0a0a0c` becomes `#0e0e10` at its centre) while lines, bands and grey text near the pointer catch it. It glides about a tenth of a second behind the mouse, appears where the mouse is on the first move, and fades when the mouse leaves. Not on touch screens, not with reduced motion or high contrast, not on `/clack`, which has its own lamp.

### 5.3 The typewriter on the home page

Dark ink on dark paper was the weakest spot. Letters inside the lamp's light are dark, letters outside are light, one by one as the lamp passes. They now read about as well as by day (2.7 to 3.1 in the middle, by day 3.1 to 3.3, depending on the paper).

When the daylight has gone there is a beat of dark, and then this lamp opens. Until then all letters are light, so the line can be read the whole time. The line it types by itself waits while the light moves.

## 6. One lamp: who decides

| Event | The choice | Storage |
|---|---|---|
| Page opens, `theme` is `light` or `dark` | that | not touched |
| Page opens, `theme` is empty, broken or blocked | none: follow the system | not touched |
| Press to the theme the system does not have | that | written |
| Press to the theme the system has | none: follow the system again | removed |
| The system changes | unchanged | not touched |
| Another tab, a page brought back, a tab shown again | read again; kept if it could not be saved | not touched |

Only a press writes. Clack's own `clack-lamp` is no longer read or written, and not deleted either, so an older version of the site would still find it. Clack's rule "night stays on this page" is replaced (only its styles stay there now), in its README, its skill and its check script, in the same step as the code.

## 7. How it is built

| File | What it does | Lines |
|---|---|---|
| `index.html` | sets the theme before the first paint | 11 |
| `src/theme/theme.css` | all night colours, the moving light, the light on the mouse | 164 |
| `src/theme/theme.ts` | the one place that knows, stores and changes the theme; `useTheme()`, `toggleTheme()`, `isChanging()` | 138 |
| `src/components/ThemeToggle.tsx` | the switch | 22 |
| `src/components/PointerLight.tsx` | tells the CSS where the mouse is | 34 |

`data-theme` on `<html>` is the output, never the memory. React reads it with `useSyncExternalStore`: no provider, and only the components that ask are drawn again. The night values sit in Tailwind's theme layer, so Clack's own night always wins, whatever loads first.

Three findings that shaped the code:

- While the light moves, the browser shows pictures of the page, and a press on a picture reaches nothing. `theme.ts` ends the movement and passes the press on.
- On a phone those pictures begin behind the address bar. So the light asks the browser where the picture of the lamp is, not where the lamp is.
- The mouse light needs no animation library: one listener sets `translate`, and a CSS transition does the gliding.

## 8. What changes elsewhere

| Where | Problem at night | Change |
|---|---|---|
| `Header.tsx`, `App.tsx` | no switch; active entry is `black` | add the two components; `var(--color-black)` |
| `SmMenu.tsx` | black star, white hover, scrim turns white | `currentColor`, hover in CSS, night colours for panel and scrim |
| `LineGap.tsx` | hard-coded light bands | variables |
| `ProfileLinks.tsx`, the three link grids | logo tiles turn white, dark pictures vanish | `bg-tile`, `thumb` |
| `Projects.tsx`, `ProjectBox.tsx` | Aiksava's logo is drawn for white; grey glow around an opened row | light tile for that logo; at night a lighter row instead of the shadow |
| timeline icons | two colour names that never existed (`edge`, `background`) | the colours they fell back to |
| `components/utils.tsx` | counter black on black; feedback box flips | variables; the box keeps its day colours |
| `index.css` | Tailwind also reads these documents and ships the class names in them | it reads only `src` |
| `Contact.tsx` | "Sending" is unreadable | night colours for the disabled button |
| `Profile.tsx` | the photo's black outline melts into its disc | a lighter disc |
| `ClackLaunch.tsx`, `ClackTeaser.tsx`, `clackTeaser.css` | own lamp; ink on dark paper; white ring gap | shared lamp; section 5.3; variables |
| `useClack.tsx`, `clack.css` | own lamp; phone menu forced light | shared lamp; rule removed |

## 9. Documents and checks

| File | For whom |
|---|---|
| `docs/dark-mode/PLAN.md` | this record |
| `src/theme/README.md` | people: how it works, why, what was measured |
| `.agents/skills/dark-mode/SKILL.md`, same copy in `.claude/skills` | AI agents: how to choose a colour, change something and check it. At most 70 lines, no colour values |
| `scripts/check-colors.mjs` in the skill | reads the source in a second: hard-coded colours, steps without a night value, exceptions that no longer exist, the two skill copies |
| `scripts/check-theme.mjs` in the skill | rows 2 to 10 and 13 above in a hidden Chrome, about 40 seconds |
| `docs/dark-mode/SUMMARY.md` | the owner: one page with a picture |

Clack's README, skill and `check-page.mjs` change where they describe or test the lamp.

## 10. Order of work

1. Colours, script in `index.html`, `theme.ts`, the switch, section 8. Row 1 must pass before going on.
2. One lamp, with Clack's documents and script. Clack's two scripts must pass.
3. The moving light, then the mouse light, which can be removed alone (one file, one CSS block, one line in `App.tsx`).
4. The two check scripts, rows 1 to 11, 13 and 14, fixes, again until clean.
5. README, skill, summary; row 12.
6. Stage by file name, never everything: `package-lock.json` and `video/` hold the owner's own work, `.claude/launch.json` is only for testing. Ask before committing; the pull request comes after the owner's yes.

Not part of this: code samples that are hard to read by day, the 20 px of sideways scrolling at 320 px, the paper samples that cross the frame line around 768 px, the unused `theme` states in the page contexts and `tailwind.config.ts` (Tailwind 4 ignores it). All are older; they are mentioned, not touched. Also not: a three-way switch, a keyboard shortcut.

## 11. What the first review changed

| Finding | From | Now |
|---|---|---|
| The palette had holes: zinc 800, 900, gray 200, rose, emerald | AI engineer, Figma designer, frontend, QA | complete, section 3 |
| A press during the reveal is lost | QA, design engineer, frontend | passed on, row 5 |
| The soft edge had no curve and ended as a smudge | design engineer | softness grows with the light; one curve both ways |
| The pressed switch changed only when the light had passed | design engineer | changes at once |
| Dark ink on dark paper on the home page | founder | section 5.3 |
| Contrast rule contradicted "light mode unchanged" | engineering manager, QA, AI engineer | row 2 is for the night, row 1 protects the day |
| The attribute was both memory and output; Clack stored on every visit | backend | section 6 |
| Changes arriving in hidden or returning tabs faded | backend, QA | only a press animates |
| Clack's smoothness check would have tested the day and passed | engineering manager, AI engineer, QA | seeds the shared theme and asserts the night first |
| Sun and moon: state or target? | founder (lamp), Figma designer and design engineer (target) | the lamp: shows the state, and it is already the site's own sign |
| Seven new colour names | Figma designer, frontend | two |
| `useSpring` for the mouse light | frontend | plain CSS transition |
| Arrows that move under the mouse | six reviewers | cut: it would change light mode |
| Mouse light: cut it, or keep it? | Figma designer, engineering manager (cut); founder, design engineer (keep) | kept, because the owner asked for mouse interactions; nearly neutral, last to be built, easy to remove |
| `SUMMARY.md` repeats the pull request | backend, founder, frontend | kept, because the owner asked for a summary; one page |

Not taken: fading the mouse light over the home paper (looked at side by side: the paper's lamp stays clearly stronger, so there is nothing to solve), and lighting the typewriter's lamp again on every visit.

## 12. What the second review changed

| Finding | From | Now |
|---|---|---|
| The browser bar got the wrong colour after a press on `/clack` | backend, frontend, own check | taken from the theme, not from the painted page |
| On phones the light would miss the lamp by the height of the address bar | design engineer | section 7; not yet seen on a real phone |
| A press held past the end of the movement was lost; the switch stayed dead when a phone was turned with its menu open | frontend | fixed, both by removing code |
| No beat of dark, and letters unreadable in it | design engineer | section 5.3 |
| Letters on the home paper had no check, nor had Safari | engineering manager | rows 2 and 14. Safari's engine hid the lamp while the light moved: fixed |
| The checks missed likely mistakes and two faults of the old code | AI engineer | sharper rules, tried on 24 mistakes and on the old code |
| Photo, glow of the lamp, haze of the mouse light | founder | lighter disc, a glow at the end, `overlay` |
| Loud line around logo tiles, menu button off centre, opened row, grey of the switch, print | Figma designer | fixed |
| Mouse light jumped when the mouse left | design engineer | it glides on while it fades |

Not taken: orange under the mouse by day (a lamp that was just switched off would look lit), regular instead of bold phrases at night (the emphasis would be gone), one browser driver for both skills (each folder works by itself), running the colour check in `npm run build` (it could stop a deployment; the owner decides), removing `--nav-active` (the `video/` project reads it).

## 13. What the last round changed

Five reviewers looked at the finished code and approved it. Changed after that:

- The lamp turns grey at once when it is switched off. The picture kept for Safari was orange and glowed on the white page.
- `npm run preview` stops when its port is taken. Before, the check could have looked at another build.
- Three more kinds of mistake are found by `check-colors.mjs`.

QA found five faults in the finished code. All are fixed, and the first four have a check now:

- Typing was lost when a text field was pressed while the light moved.
- Holding Enter on the switch changed the page 30 times a second.
- Scrolling meanwhile tore the picture.
- `/clack` printed light text at night.
- The star in the open phone menu was dark grey by day instead of black.

Row 12: a fresh agent built the page. It found the skill by itself, and the page is right by day and night, on a laptop and on a phone. It also hit two traps in the scripts, both gone: giving `blue-50` a night value broke the colour check, and an opened picture has no text to measure.
