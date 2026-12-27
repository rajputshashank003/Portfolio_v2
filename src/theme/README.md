# Day and night

The site has one lamp. By day the page is white. Press the lamp in the header and the daylight drains into it; press it again and the light spreads out from it. At night a soft light travels with the mouse. The lamp in the Clack section and the one on `/clack` are the same switch.

How to choose a colour, change something and check it is in `.agents/skills/dark-mode/SKILL.md`. How it came about is in `docs/dark-mode/PLAN.md`.

## Where things are

| File | What it does |
|---|---|
| `theme.css` | All night colours, the moving light, the light on the mouse. |
| `theme.ts` | The one place that knows, stores and changes the theme. |
| `../components/ThemeToggle.tsx` | The switch in the header. |
| `../components/PointerLight.tsx` | Tells the CSS where the mouse is. |
| `/index.html` | Sets the theme before the first paint. It repeats the rule of `theme.ts` and the page colour, because nothing else is loaded yet. |

## Colours

Tailwind's classes read CSS variables. `data-theme="dark"` on `<html>` gives those variables other values, and every component changes without knowing about it.

A step is a job, not a brightness. `white` is the page, `zinc-200` a frame line, `zinc-950` a heading, by day and night. So at night `white` is nearly black and `zinc-950` nearly white. Most classes need no `dark:` next to them.

The night values are in a CSS layer. Clack's own night is in none, so it wins on `/clack`, whatever loads first. They apply only on screens: the printed page is light.

## Who decides

1. What the visitor chose, stored as `theme` in localStorage.
2. If nothing is stored, the system.

Only a press stores something. Choosing what the system says anyway removes it, so the site follows the system again: an empty `theme` is normal. Other tabs, a system that changes and a page the browser brings back are followed at once. If the choice cannot be stored, it lasts until the page is closed.

## The moving light

It uses the browser's View Transitions: the browser takes a picture of the page before and after, and the bright one is shown through a round, soft mask that shrinks or grows. The curve gets faster as the light grows; played backwards it is right for the night. Browsers without View Transitions change at once, and with reduced motion there is a plain fade.

What was found out:

- **The size of the light must be set before the change.** Chrome reads `--far` once, when the movement starts. Set later, there is no light at all, and nothing complains.
- **The place must be set after it.** On a phone the pictures begin behind the address bar, so `aim` asks for the picture of the lamp.
- **A press meanwhile lands on `<html>`,** because the page is only a picture. `pass` ends the movement and hands the press on. It stays after the end, for presses that are let go later. A text field also needs the focus, which a passed click does not give.
- **Scrolling ends the light.** The old page is a still picture and would tear from the new one.
- **A held Enter presses a button 30 times a second.** All switches with `aria-pressed` or `role="switch"` take it once.
- **Colours must not fade on their own underneath.** Tailwind's transition classes are stopped while the light moves. A transition written in CSS has to stop itself, as in `clackTeaser.css`.
- **Safari may not draw the new picture of the lamp before the end.** The old one stays underneath, or the lamp would be missing.

`/clack` plays its own dusk and dawn, so the moving light stays away there.

## The light on the mouse

It multiplies what is there (`overlay`), so the page stays black while lines and grey text catch it. A CSS transition does the gliding. It is there only for a mouse, at night, with normal motion and contrast. To remove it: `PointerLight.tsx`, its line in `App.tsx` and the last block of `theme.css`.

## What was checked

On 27 December 2026, on a production build, with the scripts of the skill and by hand:

- Light mode is the same as before in 28 pictures (7 pages, 4 sizes), and so are the open phone menu, opened rows and the form with mistakes and while sending. Not compared: the random words on `/clack` and pictures that were still loading.
- All text at night has at least 4.5 to 1 and icons 3 to 1. Fainter on purpose, as by day: the caption above the name, the published feedback box, the letters on the typewriter's paper.
- With the processor slowed 4 times (laptop) and 6 times (phone) the light draws at least 90% of the frames of the browser's plain fade.
- It adds about 1.5 KB of script and 1.5 KB of styles, compressed, and no package.
- Safari's engine on a Mac shows the same, without errors.

Not checked: real phones, Firefox, Windows and the Safari app itself.
