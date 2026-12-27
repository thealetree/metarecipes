# Look and feel

The approved screens are drawn by `flow.mjs`. Colors and shared pieces live in `lib.mjs`; if this page and that file differ, the file is right.

## Colors
| Job | Light | Dark |
|---|---|---|
| Background | `#ffffff` | `#11152c` |
| Text | `#141a3a` | `#eef0fb` |
| Quiet text | `#555b78` | `#aab1d2` |
| Lines | `#dcdfea` | `#2d3459` |
| What you set (cobalt) | `#1f3fd1` | `#4562f5` |
| Links | `#1f3fd1` | `#a3b4ff` |
| What moved with it (coral) | `#f2604a` | `#ff8b78` |
| Knob at rest | `#eef0f7` | `#252c52` |

Stage colors appear only in the timeline and its steps: work `#ffd84d`, rise `#93dfc4`, cook `#ffa647`, cool `#d8dbe6`.

## Rules
- One column, read top to bottom: the food, how it feels, what's in it, how to make it. Wide, even gaps.
- Flat shapes only. No gradients, shadows, bevels or textures. Thin lines instead of cards.
- One solid button on a page. Everything else is a text link.
- Knobs are pale until touched. Cobalt marks the one being turned; a thin coral arc marks any that follow.
- A changed amount shows a coral dot and "was 305". Color never carries meaning alone.
- Dragging sideways turns a knob, so swiping up and down still scrolls.
- Only the current step is open.
- Type is Familjen Grotesk, with large numbers and short plain labels.
