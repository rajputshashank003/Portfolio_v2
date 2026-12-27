# Clack, the typewriter speed test

A typing speed test at `/clack` that looks, moves and sounds like a typewriter. A lamp on its carriage turns the page from day to night, and the rest of the site with it.

![Clack by day on pink paper, by night on mint paper with its settings menu open, and on a phone with the paper colours](preview.jpg)

This file holds what was found out while building it, so nobody has to find it out again. How to run, check and repair the page is in `.agents/skills/clack-typing-test/SKILL.md`.

## Where things are

| File | What it does |
|---|---|
| `Clack.tsx` | The page. `CONTROLS` at the top picks what stands to the right of the times: `v1` is a sound and a plain lamp button, `v2` a sound button and a lights menu, `v3` (in use) one settings menu for everything. |
| `useClack.tsx` | React state, the remembered choices (`clack-blink`, `clack-sound`, `clack-limit`, `clack-paper`, `clack-tint`, `clack-punctuation` and `clack-numbers` in localStorage), and day or night (from `src/theme`) and the paper on `<html>`. |
| `session.ts` | One typing session: reads the text field, keeps the time, handles focus and phone keyboards, and drives the machine and the sounds. |
| `engine.ts` | The typing rules and the scoring. No React and no DOM, so Node can check it alone. |
| `machine.ts` | Moves the paper, carriage, hammer, lamp and lights. |
| `sound.ts` | Makes the sounds. There are no audio files. |
| `words.ts` | The word list. |
| `papers.ts` | The names of the papers. Their colours are in `clack.css`. |
| `clack.css` | All styles, the papers, the night colours, and the header and footer while this page is open. |
| `components/` | The still parts: `Machine`, `Report` (the results), `Controls` (the button row), `SettingsMenu` (v3), `LampMenu` (v1 and v2), and `SwitchRow` and `usePopup`, which the menus share. |

Shared files that know about the page:

- `src/components/ScreenRoutes.tsx` has the route.
- `src/components/utils.tsx` has `clack` in `ScreensOptions`, which makes the header entry and its link.
- `src/components/SmMenu.tsx` has the entry in the phone menu.
- `src/components/Header.tsx` takes the colour of the active entry from `--nav-active`, which is set only here. Other pages use `--color-black`.
- `src/theme` leaves the moving light and the light on the mouse away here, and the switch in the header does not take the focus from the typing.

## What happens when a key is pressed

1. An invisible text field on the typed line receives it. `session.ts` compares the field with what it already has, and so learns what was added or removed. It does not use key codes: phone keyboards compose, predict and swipe words without sending any.
2. `engine.ts` judges the letter.
3. `machine.ts` prints the letter, swings the hammer and sends the carriage on. It writes a few styles directly. React is not involved, which keeps typing smooth on slow phones.
4. `sound.ts` plays a strike.

React renders only when the phase (`ready`, `typing`, `done`), the seconds left or a setting changes.

## Typing rules

They follow Monkeytype, because people already know it. Its public code was read for its behaviour only (commit `b03a287`, 19 December 2026). It is under the GPL, so none of its code, words or sounds are used here.

- The clock starts with the first letter and stops exactly at the limit, even in the middle of a word. The limits are 15, 30 (default) and 60 seconds.
- Space does nothing before the first letter of a word. After that it always ends the word. Ending it early counts as one wrong press and marks the missing letters.
- Backspace is free inside a word. It goes back into the word before only if that one has a mistake. With Option, Ctrl or Cmd it clears the word.
- Esc, or Tab then Enter, brings new words. On the results, Enter or a click on the paper does too.
- Punctuation and numbers are off at first; changing either brings new words. Punctuation makes sentences with capitals and `. , ? !`. There are no quotes or apostrophes, because phone keyboards replace them with curly ones. About one word in eight becomes a number of up to four digits.

Different from Monkeytype on purpose:

- A wrong letter prints what was hit, in red, as a typewriter would. Monkeytype shows the expected letter.
- Up to 20 letters past the end of a word are struck over each other in the gap, so lines never shift while typing.
- Held keys do not repeat, and corrections made by a phone keyboard are ignored.
- The bell rings only when the time is up.

## Scoring

| Figure | How it is worked out |
|---|---|
| wpm | Characters in fully correct words, each with the space after it, divided by 5, per minute. The unfinished last word counts while it is right so far. |
| raw | All characters left on the paper, divided by 5, per minute. |
| accuracy | Right presses out of all presses, rounded down. Fixing a mistake does not take it back. |
| consistency | How even the speed was from second to second: `100 × (1 − tanh(c + c³/3 + c⁵/5))`, where `c` is the spread of the speeds divided by their average. |

`check-rules.mjs` in the skill has worked cases for these.

## The look

It was measured frame by frame from two screen recordings of a typewriter app, one on a phone and one on a laptop. Both are silent, and neither is in this repository. Sizes are in cells: one cell is the width of a letter, and `machine.ts` picks it to fit the screen.

| What | In the recordings | Here |
|---|---|---|
| Paper roll | A cylinder with a radius of 13.7 cells. A line `n` rows up sits at `R × sin(n × spacing / R)`. | Same (`CURL`) |
| Line spacing | 1.75 cells | 2.1 (`LINE`), so the next line fits above the rod |
| Typed line | 2.9 cells above the carriage | Same |
| Carriage | 8.2 × 3.5 cells | Same |
| After a letter | The letter lands, then the carriage moves on, about 130 ms in all | Same (`STEP_DELAY`, `STIFFNESS`) |
| Hammer | Up within a frame, then a dip just below its rest | Same (`strike`) |
| New line | About 200 ms | Same |
| Caret | 434 ms on, 434 ms off | Same, but it stays on while typing |
| Typeface | Special Elite; ink clogs the bowl of the "o" | Same |
| Lamp colour | `#edb3b7` on paper `#3a2a38` | Same |
| Lamp reach | Full for 5 cells, half at about 12, gone at 18 | Same, with a softer tail to 25 |
| Lamp shape | 49° to each side, soft from 41° to 57°, from a point 1.2 cells below the top of the carriage | Same |
| Nightfall | The carriage darkens, then the paper and the page. After a dark beat the lamp grows out of the carriage, from 440 to 740 ms. | Same, with a short dusk in between |

Different from the recordings on purpose:

- The words to type are printed faintly ahead, because a test needs something to copy.
- A letter appears on the next frame, before the hammer is done, so fast typing feels instant.
- Typed letters are always darker than the words still to type. At night those words are light outside the beam, so the whole line stays readable.
- The recordings never switch back to day. Here the lamp goes out first, and the light returns through a short dawn.
- The lamp opens up over the results.
- The lights can blink in turn. That was a later wish and is off at first.
- Left out: the camera tilt and glare, the sped-up timing, the stickers, the app's own buttons and its word counter.

The words still to type are printed twice: in plum above the light, which reads on lit paper, and in white below it, which reads on dark paper. The beam lies under the ink, or it would wash the letters out.

## Day and night

Day and night belong to the whole site (`src/theme`): the lamp here, the switch in the header and the lamp on the home page are one. `useClack.tsx` repeats the theme as `data-clack` on `<html>`, `day` or `night`, while the page is open, and removes it on the way out. This page plays its own dusk and dawn, so the site's moving light stays away. While printing it is always `day`, or light text would land on white paper. At night `clack.css` gives Tailwind's colour variables values that suit the paper. They win over the site's night values because they are in no CSS layer.

Two more attributes come and go: `data-clack-sky` plays dusk or dawn once per switch, and `data-clack-calm` fades the header and the buttons while typing with a mouse at hand.

The footer is hidden on this page, and so are the frame lines of the header, because they cut across it.

`html[data-clack]` has a background of its own, `--page`, because the tint and the night colour it. The other pages get theirs from `src/theme/theme.css`.

## Settings

New words stands left of the times and settings right of them, so the row is balanced. What is used often (lamp, sound, blinking lights) is a switch on the first view. Paper and typing have a view of their own, which slides in at the same place, so the menu stays small enough for a phone with its keyboard open.

Clicking in the menu does not take the focus from the typing field. Esc or a click elsewhere closes the menu and nothing else; typing on closes it too. From the keyboard, the focus moves along with the views.

## Papers

`useClack.tsx` puts the name of the paper on `<html>` as `data-clack-paper`. Every paper in `clack.css` has the same nine values: the paper and its darker top, `--deep` (a dark shade that all print, icons and lines are mixed from), the carriage and its edge, and for the night the dark paper, its top, the carriage and the lamp light. Pink is the one from the recordings. The samples in the menu carry the same attribute, so they cannot drift from the real thing.

"Tint the page" mixes 38% of the paper into the white around it and into the header, by day only. The night around the paper is the same for all.

Measured contrast: by day the words still to type have at least 4.5 to 1 on every paper. By night they have at least 3 to 1 both in and out of the light; more in one place means less in the other, because the same print has to work on both. The print is 18px or more. `check-page.mjs` checks these limits. A wrong letter is about 2.7 to 1 at night, as in the recordings, and its colour is the only thing that marks it.

## Phones

- A phone keyboard shrinks only the visual viewport, so the page takes its height from there (`fit` in `session.ts`).
- The text field has 16px type, or iOS zooms in. It sits on the typed line, so the browser scrolls to the right place.
- When the time is up the keyboard closes. Taps in the next 0.8 seconds are ignored, because the last key presses would land on the results and wipe them.

## Sound

Opening the sound output blocks the page for about 90 ms. That happens 0.3 seconds after the page loads, so the first key is not held up. Browsers keep it silent until a tap or a key press. Chrome prints a warning about this when the page is opened directly; that is expected.

## What was checked

On 23 December 2026, on a production build. The two scripts passed again on 27 December, when the lamp became the whole site's:

- Both scripts of the skill pass. They cover the rules, a whole run, mistakes, the settings menu, the papers, a phone keyboard that composes and corrects, leaving the page, and smoothness.
- Typing at about 140 wpm, at night with blinking lights, stayed smooth with the processor slowed 4 times (laptop) and 6 times (phone): at most 1 late frame in 400.
- It was looked at in Chrome from 320 × 568 to 2560 × 1440, including a tablet and a phone on its side. In Safari's engine only still pictures were checked, at laptop and phone size.
- All six papers were looked at in Chrome by day and night, at 390 × 844 and 1280 × 800.
- Before the settings menu and the papers were added, the portfolio, components, designs and blockchain pages match the version before this page pixel for pixel, apart from the new entry in the header.

Not checked: a real iPhone or Android phone, Windows, Firefox, motion in Safari, the papers and the settings menu in Safari, punctuation with a real phone keyboard (some move the space when a mark follows a suggested word), and how the sounds are to the ear.

The typeface is loaded from Google Fonts, and only on this page. Without a connection to it the page falls back to Courier New. To host it here like the site's other fonts, put the file in `public/Fonts` and change the address in `@font-face` in `clack.css`.
