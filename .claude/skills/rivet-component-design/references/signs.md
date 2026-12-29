# Signs of a template look

What makes a screen look generated or unfinished, how to find it and what to do instead. For components, their examples, showcases and templates.

Adapted, in our own words and cut down to what fits Rivet, from:
- [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: shortened, reordered, our exceptions added. Keep this credit in every copy.
- [deslop-ui](https://github.com/gwevans/skills/blob/main/skills/deslop-ui/SKILL.md) by gwevans, MIT.

Order of authority: what the user said > `DESIGN.md` > this list.

## How to use it

1. **Look first, change nothing.** One line per finding: what a person sees, where it lives, how you know (seen or measured).
2. **Say how much.** Heavy: the screen would fit any other product if you swapped the name. Light: only craft is off, fix that. None: say so and stop. A good screen is not changed to make it different.
3. **Take away before you add.** A removed gradient is not replaced by another decoration. Most fixes delete something.
4. **Fix in this order**, each one can make the next unnecessary: words, what is on the screen at all, spacing and alignment, type, colour, icons, details, motion.
5. **Show now and proposed side by side** with the real styles before you touch shipped code.

Sweep: `node .claude/skills/rivet-component-design/scripts/signs.mjs <built site url> <example ids or a file with them>`, again with `--dark` and `--width 1280`. It gives places to look at. Known false hits: text over a moving mark or a picture (contrast 1.0x), closed days and other things that are pale on purpose, sizes demos.

## The list

**Words**
| Sign | Instead |
| --- | --- |
| Acme, John Doe, Lorem ipsum, "Item 1" | one believable case with names, numbers and one long value |
| Submit, Click me, Press me, Learn more | the action itself: "Create account", "Send invite" |
| "Search animals...", "Tell us about yourself..." | "Search", or an example of a real value; no dots |
| Title Case On Buttons, CAPITALS WITH WIDE LETTERS, "01" | sentence case, a plain heading |
| "Selected: none", "Last action: none" under a demo | show the result where a person would look for it, or print nothing until something happened |
| `62% · Search · today` | spacing, a second line or a comma |
| greeting headline, slogan, "Built for X, not Y", exclamation mark | what the screen is, or what changed |
| a line under a label that repeats the label | nothing |
| the same fact two or three times | once, in the place where it is used |
| "+12%" alone | what it is compared with |
| made-up praise, customers or statistics | leave it out; invented data is called sample data |

**What is on the screen**
| Sign | Instead |
| --- | --- |
| an icon in a grey square beside every title | no icon, unless it tells apart things of one list |
| a small chart in a number card that explains nothing | the number and its comparison |
| promo or hero that pushes the products off the first screen | at most about 240 px high, also on a phone; fewer words there, not a taller card |
| glossy gradient balls as people | a photo from `_assets`, initials on a quiet fill, or our light two-hue gradient picked by the name (same person, same colours) with deep letters of the same hue |
| sparkles for anything clever | the word for what it does; a sparkle only for the Ultra level |
| badge on everything ("New", "Popular") | a badge for the exception |
| two filled buttons in one view | one filled, the rest quiet |
| a card in a card, a line around a filled box | space, or one of the two |

**Craft**
| Sign | Instead |
| --- | --- |
| a control that cannot be seen on its ground (track 1.0 : 1) | at least a visible step from the ground, in both themes |
| muted text on a coloured button | share of the button's own text colour, never `--muted` |
| `--success`, `--warning`, `--danger` as text colour | their `-soft-foreground` |
| text under 11 px | 11 px and more room, or no text |
| choices in one row with different widths | equal columns |
| icon lower or higher than the first line of its text | same middle line, checked in pixels |
| four or more icon sizes on one screen | one for rows, one for headers |
| a gap that is not on the scale (15, 9, 7) | the nearest step; a half pixel for the eye gets a comment |
| prices and percentages without fixed-width digits | `tabular-nums` |
| weight of a tab or row changes when chosen | colour or the mark changes, the weight stays |

**Colour and motion**
| Sign | Instead |
| --- | --- |
| gradient over two hues, coloured glow, gradient letters | one flat fill |
| coloured edge on the left of a card | the state in words, with a dot or an icon |
| `transition: all`, growing on hover | the properties that change |
| motion that never ends on something that is not live | still |

## What stays, although such lists call it slop

Rulings of the user. Not findings:
- bounce that can be seen on small icons, parts that grow and split, springs
- moving light of voice and AI parts (`Veil`, `BorderBeam`, `Aurora`, orb), the running border and the stars of Ultra
- pill buttons, weight 600 for titles, tight letters on large titles
- moving light on the brand panel of a sign-in page; the words on it still have to be true
- brand gradient on `variant="brand"` and progress `color="brand"`
- small charts where the chart is the content (sensor, ticker, stock row)
- colours that carry a meaning in a picture (home plan, energy, pots)
