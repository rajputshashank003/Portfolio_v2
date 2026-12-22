# Clack, the typewriter speed test

A typing speed test at `/clack` that looks, moves and sounds like a typewriter. A lamp on its carriage turns the page from day to night, on this page only.

![Clack by day, by night with its lights menu open, and on a phone](preview.jpg)

This file holds what was found out while building it, so nobody has to find it out again. How to run, check and repair the page is in `.agents/skills/clack-typing-test/SKILL.md`.

## Where things are

| File | What it does |
|---|---|
| `Clack.tsx` | The page. `LAMP_CONTROL` at the top picks the lamp control: `v1` is a plain on/off button, `v2` a menu with switches for the lamp and the blinking lights. |
| `useClack.tsx` | React state, the remembered choices (`clack-lamp`, `clack-blink`, `clack-sound` and `clack-limit` in localStorage), and day or night on `<html>`. |
| `session.ts` | One typing session: reads the text field, keeps the time, handles focus and phone keyboards, and drives the machine and the sounds. |
| `engine.ts` | The typing rules and the scoring. No React and no DOM, so Node can check it alone. |
| `machine.ts` | Moves the paper, carriage, hammer, lamp and lights. |
| `sound.ts` | Makes the sounds. There are no audio files. |
| `words.ts` | The word list. |
| `clack.css` | All styles, the night colours, and the header and footer while this page is open. |
| `components/` | The still parts: `Machine`, `Report` (the results), `Controls` (the button row) and `LampMenu` (v1 and v2). |

Four shared files know about the page:

- `src/components/ScreenRoutes.tsx` has the route.
- `src/components/utils.tsx` has `clack` in `ScreensOptions`, which makes the header entry and its link.
- `src/components/SmMenu.tsx` has the entry in the phone menu.
- `src/components/Header.tsx` takes the colour of the active entry from `--nav-active`, black when unset, so it can turn white at night.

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

`useClack.tsx` sets `data-clack` on `<html>` to `day` or `night` while the page is open, and removes it on the way out. Everything dark depends on that attribute, so no other page can turn dark. At night `clack.css` gives Tailwind's colour variables other values on `<html>`. That recolours the shared header and footer without editing them. The phone menu gets its light values back.

Two more attributes come and go: `data-clack-sky` plays dusk or dawn once per switch, and `data-clack-calm` fades the header and the buttons while typing with a mouse at hand.

The frame lines of the header and footer are hidden on this page, because they cut across it.

## Phones

- A phone keyboard shrinks only the visual viewport, so the page takes its height from there (`fit` in `session.ts`).
- The text field has 16px type, or iOS zooms in. It sits on the typed line, so the browser scrolls to the right place.
- When the time is up the keyboard closes. Taps in the next 0.8 seconds are ignored, because the last key presses would land on the results and wipe them.

## Sound

Opening the sound output blocks the page for about 90 ms. That happens 0.3 seconds after the page loads, so the first key is not held up. Browsers keep it silent until a tap or a key press. Chrome prints a warning about this when the page is opened directly; that is expected.

## What was checked

On 23 December 2026, on a production build:

- Both scripts of the skill pass. They cover the rules, a whole run, mistakes, the lights menu, a phone keyboard that composes and corrects, leaving the page, and smoothness.
- Typing at about 140 wpm, at night with blinking lights, stayed smooth with the processor slowed 4 times (laptop) and 6 times (phone): at most 1 late frame in 400.
- It was looked at in Chrome from 320 × 568 to 2560 × 1440, including a tablet and a phone on its side. In Safari's engine only still pictures were checked, at laptop and phone size.
- The portfolio, components, designs and blockchain pages match the version before this page pixel for pixel, apart from the new entry in the header.

Not checked: a real iPhone or Android phone, Windows, Firefox, motion in Safari, and how the sounds are to the ear.

The typeface is loaded from Google Fonts, and only on this page. Without a connection to it the page falls back to Courier New. To host it here like the site's other fonts, put the file in `public/Fonts` and change the address in `@font-face` in `clack.css`.
