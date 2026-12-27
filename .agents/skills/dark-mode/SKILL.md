---
name: dark-mode
description: Day and night colours. Use before adding or changing any page, component, icon, picture, shadow or colour in src/, even if nobody mentions dark mode, and for anything wrong at night. Also for the lamp in the header, the moving light and the light on the mouse.
---

# Dark mode

How it works and why is in `src/theme/README.md`. This file is for working on it safely.

## Pick a colour

A step is a job, not a brightness. At night `white`, 50, 100, 200 and 300 are dark, and 700 to 950 and `black` are nearly white. **So the usual classes are right as they are, and the usual `dark:bg-zinc-900` is a bright box.**

| For | Use |
|---|---|
| Page, panels | `bg-white`; the row under the mouse `hover:bg-neutral-50` |
| Lines | `border-neutral-200`, stronger `border-zinc-300` |
| Text | `text-zinc-950`, `text-gray-800`, `text-zinc-500`, muted `text-zinc-400` |
| Main button | `bg-zinc-950 text-white` |
| A square that is dark by day and night | `bg-tile text-white dark:text-black` |
| Dimmed page behind something | `bg-black/20 dark:bg-white/60` |
| Something that floats | a border and `dark:bg-zinc-100`: shadows do not show at night |
| A picture or screenshot | add `thumb` to the `<img>`, or to the box that crops it |
| svg | `currentColor` |
| A colour in a prop or style | `var(--color-…)` |
| A colour without a night value | give it one in `theme.css`, next to the others |

`lamp` is only for the lit switch.

## Rules that must hold

1. **Light mode does not change** because of something done for the night.
2. **All night values are in `src/theme/theme.css`.** Not in components, not in `tailwind.config.ts`, which does nothing.
3. **Only `toggleTheme(button)` changes the theme**, and `useTheme()` reads it. No `prefers-color-scheme` and no `data-theme` elsewhere. The one exception, `data-theme="light"`, is for the feedback box. The unused `theme` states in some page hooks do nothing: do not copy them.
4. **Only a press writes `theme` to localStorage.** Empty is normal.
5. **Nothing fades by itself while the light moves.** Tailwind's `transition` classes are handled; a transition written in CSS has to stop during `html:active-view-transition`.
6. **`/clack` has colours of its own**: see the skill `clack-typing-test`.

## Check it

```bash
node .agents/skills/dark-mode/scripts/check-colors.mjs
npm run build && npm run preview -- --strictPort
node .agents/skills/dark-mode/scripts/check-theme.mjs
```

The first takes a second. Keep the preview running in the background or in a second terminal; if its port is taken, stop what is there, or the check looks at another build. The last takes about 40 seconds; part of a check's name after the address runs only that one. It fails for a page it does not know: add new pages, and what opens on them, to `STATES`. Then look at the page yourself, day and night, laptop and phone.

## When something is wrong

| What you see | Look at |
|---|---|
| A bright box at night | `dark:bg-zinc-900` or a hard-coded colour |
| Text or icon gone at night | `fill="black"`, `text-white` on `bg-tile` |
| Flash of the wrong theme | the script in `index.html`; `npm run dev` always flashes |
| No light, or it ends beside the lamp | `reveal` and `aim` in `theme.ts` |
| Presses get lost | `pass` in `theme.ts` |
| Wrong only on `/clack` | the `--color-…` list in `clack.css` |

## Common changes

- **A night colour**: its line in `theme.css`. The page colour is also in `index.html` and `theme.ts`; the first script reminds you.
- **Speed and softness of the light**: `@keyframes daylight` and the rules above it.
- **The light on the mouse**: the last block of `theme.css`.

## Before you finish

Both scripts pass, `FINE` and `FAINT` in them did not grow without a reason you can name, and `src/theme/README.md` is still true. After changing this file, copy it to `.claude/skills/dark-mode/`.
