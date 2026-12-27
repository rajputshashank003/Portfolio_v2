# Dark mode: summary

The site has one lamp. Press it in the header and the daylight drains into it. Press it again and the light comes back.

![Day, the light draining into the lamp, night; the components, designs and Clack pages at night; the home page on a phone](preview.jpg)

## What visitors get

- **A lamp in the header**, on every page and every size. Until someone presses it, the site follows their system.
- **A moving light** between day and night, 0.55 seconds, from and to the lamp that was pressed.
- **A soft light on the mouse** at night: lines and grey text near it catch the light, the page stays black.
- **The right colours from the first moment**, without a white flash.

## What changes in what was already there

- Light mode looks the same, apart from the lamp.
- The lamp in the Clack section and the one on `/clack` now switch the whole site. Before, night stayed on Clack.
- Someone whose system is dark sees the site at night on the first visit, Clack too. An old choice made with Clack's lamp is not carried over.
- On phones the browser's bar is white by day (it was navy) and black at night.

## What it costs

About 1.5 KB of script and 1.5 KB of styles, compressed. No new package. With the processor slowed 4 to 6 times it draws at least 90% of the frames of the browser's plain fade.

## Where to read on

| | |
|---|---|
| How it works | `src/theme/README.md` |
| How to change it, for people and AI agents | `.agents/skills/dark-mode/SKILL.md` |
| The plan and the reviews | `docs/dark-mode/PLAN.md` |

## Still open

- Not tried on real phones, in Firefox, on Windows or in the Safari app. Safari's engine on a Mac works.
- Older things that were left alone: 20 px of sideways scrolling on 320 px wide phones, paper samples that cross the frame line around 768 px, code samples that are hard to read by day, one file that is not found when the page loads.
