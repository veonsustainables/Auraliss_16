# Ayam and Zyren

Both are original living creatures, made in code. There is no picture, model file or outside artwork behind them.

- **Ayam** is the lead engineer: a tall silver wolf in a long dark work coat with turquoise seams, heavy boots and gloves. A device on his wrist shows live readings. Until v2.2 he was a small cream-coloured creature, which looked childish.
- **Zyren** is a white moth spirit with a deep soft collar, feathered antennae and large sea-green wings that fold like a cloak.

## What felt mechanical in the frozen version

The first stand-ins were two machines, a black one on four legs and a white one with blades.

| Where | What felt mechanical |
|---|---|
| Zyren, everywhere | She bobbed up and down on one even wave. |
| Zyren, everywhere | Head, body and entrance all slowed down the same way, without overshoot, so nothing had weight. |
| Zyren, everywhere | Her head followed the cursor in one long glide, the way a camera does. |
| Ayam, everywhere | His tail was one wave at a fixed speed, and his breath repeated exactly. |
| Ayam, Home, Products, his page | He marched in at one speed with an even step, turned on the spot and stopped. |
| Both, everywhere | They looked at the cursor without ever looking away. A light went on and off instead of an eye that blinks. |
| Both, Products and own pages | Poses changed all at once, as if a switch was turned. |

## What they do now

| | Ayam | Zyren |
|---|---|---|
| **Gaze** | Eyes first, then the head, slowly and without a swing. The shoulders come last. | Eyes jump, then the head turns in one short movement and holds still before it moves again. |
| **They look at** | The cursor when it moves, then back to the data, the heading you are reading, or Zyren. | The cursor when it moves, now and then the heading you are reading, each other. |
| **Blinks** | Real lids, slowly, and not often. | Real lids, every 2 to 6 seconds, sometimes twice, and sometimes with a turn of the head. |
| **Small life** | Deep, even breath. One ear flicks, rarely. Weight from one foot to the other. | Her fur ruffles in a short shake, the antennae twitch, the folded hands settle. |
| **Follow-through** | One slow sweep of the tail. The coat follows the legs, a little late. | Wing tips and the long tails arrive after the wings. The two wings are never quite in step. |
| **Signature** | One firm nod. It is the only gesture he makes. | Wings open with a spring and close slowly, until they hang like a cloak. |
| **Movement** | A slow stride: each foot stays where it stands. He folds his arms, checks a sensor, points, reads the data, kneels, and sits on his equipment case. | She hovers on a soft, uneven wing beat, leans into a glide, sinks a little when she arrives. |
| **Entrance and exit** | Motes of light gather into him and he walks to his place. On leaving the page he turns back into light. | She glides down out of the light with wide wings. On leaving, the same light. |

The hologram is a panel of live readings above Ayam's wrist only. On Digital Twin he watches the data build the twin, and folds his arms when you push it too far.

## The shared light

Both have the same grade since v2.2: less colour, more contrast, deeper shadows that darken toward the feet, and one turquoise rim light, always from the right. Ayam stands in a pool of light and is seen from slightly below. The grade is the function `grade()` in `fur.ts`.

With reduced motion, or without WebGL, both are still pictures with a gentle fade.

## Where things are

| What | Where |
|---|---|
| Fur, eyes, lids, light, motes | `src/stage/characters/fur.ts` |
| What they notice, when they blink, how they arrive | `src/stage/characters/living.ts` |
| Their bodies, colours and movements | `src/stage/characters/ayam.ts`, `zyren.ts` |
| Ayam's hologram | `src/stage/characters/hologram.ts` |

To change a colour, edit the list at the top of `ayam.ts` or `zyren.ts` (red, green, blue in linear light, 0 to 1). Afterwards make the still pictures again: `npm run stills -- ayam`.
