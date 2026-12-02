---
version: alpha
name: Lifora-our-garden
description: A cinematic botanical identity for Lifora (lifora360health.com), a healthcare service whose voice is a garden. Two moods share one continuous page. A dark forest-green immersive mode carries the landing and the story; a warm editorial cream mode carries the medical, team and contact sections. Flowers supply the colour (coral, blush, violet, amber) against deep green. Type is large, elegant serif with very few words per screen. There are no slide-like colour blocks and no conventional header: the logo is the only navigation, and it opens a transparent glass bar.

colors:
  # forest mode (landing, story)
  forest: "#0B1912"
  forest-night: "#030504"
  forest-raised: "#13261B"
  on-forest: "#F5EFE2"
  on-forest-muted: "#AEBBB2"
  forest-line: "rgba(245,239,226,0.16)"
  # cream mode (medical, team, contact)
  paper: "#FBF7F0"
  cream: "#F5ECDD"
  sage: "#ECF2EC"
  dawn: "#F8EEE8"
  card: "#FFFDF9"
  ink: "#1E2E2C"
  deep-green: "#063F3C"
  deep-green-2: "#0B5550"
  muted: "#5A6764"
  line: "#E3D8C6"
  # flower accents
  amber: "#D9A13A"
  amber-ink: "#8A5E12"
  amber-glow: "#E2B45A"
  coral: "#FF856B"
  blush: "#D9779A"
  violet: "#8F5CFA"
  leaf: "#2E9469"

typography:
  display-hero:
    fontFamily: "Cormorant Garamond, Cormorant, Georgia, serif"
    fontSize: clamp(3.2rem, 2rem + 6vw, 7.5rem)
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: 0.01em
  display-statement:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: clamp(2.6rem, 1.6rem + 4.6vw, 6rem)
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: -0.01em
  heading-2:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: clamp(2.2rem, 1.6rem + 2.8vw, 4rem)
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: -0.01em
  heading-3:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: clamp(1.6rem, 1.35rem + 1.1vw, 2.3rem)
    fontWeight: 500
    lineHeight: 1.12
  scene:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: clamp(1.7rem, 1.25rem + 1.9vw, 2.9rem)
    fontWeight: 500
    lineHeight: 1.3
  accent-italic:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontStyle: italic
    fontWeight: 500
  lead:
    fontFamily: "Jost, Futura, Avenir Next, system-ui, sans-serif"
    fontSize: clamp(1.15rem, 1.05rem + 0.45vw, 1.4rem)
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Jost, Futura, Avenir Next, system-ui, sans-serif"
    fontSize: clamp(1.02rem, 0.98rem + 0.2vw, 1.12rem)
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Jost, sans-serif"
    fontSize: clamp(0.82rem, 0.8rem + 0.1vw, 0.88rem)
    fontWeight: 500
    letterSpacing: 0.22em
    textTransform: uppercase
  nav:
    fontFamily: "Jost, sans-serif"
    fontSize: 0.72rem
    fontWeight: 500
    letterSpacing: 0.2em
    textTransform: uppercase

rounded:
  sm: 8px
  card: 22px
  photo: 28px
  pill: 999px

spacing:
  gutter: max(20px, env(safe-area-inset-left))
  stack: clamp(1.2rem, 2.5vw, 2rem)
  stack-xl: clamp(3rem, 7vw, 6rem)
  section: clamp(6rem, 18vh, 12rem)
  container: 1120px
  container-narrow: 760px

components:
  logo-dock:
    backgroundColor: "rgba(251,247,240,0.42)"
    border: "1px solid rgba(6,63,60,0.16)"
    backdropFilter: "blur(14px) saturate(1.3)"
    rounded: "{rounded.pill}"
    height: 52px
  logo-dock-forest:
    backgroundColor: "rgba(10,22,16,0.28)"
    border: "1px solid rgba(245,239,226,0.26)"
  next-link:
    backgroundColor: "rgba(255,253,249,0.6)"
    border: "1px solid {colors.line}"
    textColor: "{colors.deep-green}"
    typography: "{typography.heading-3}"
    rounded: "{rounded.card}"
    padding: 1.6rem 1.8rem
  next-link-hover:
    backgroundColor: "{colors.deep-green}"
    textColor: "{colors.on-forest}"
  reach-card-whatsapp:
    backgroundColor: "{colors.deep-green}"
    textColor: "{colors.on-forest}"
    rounded: "{rounded.photo}"
  reach-card-mail:
    backgroundColor: "{colors.card}"
    border: "1px solid {colors.line}"
    textColor: "{colors.deep-green}"
    rounded: "{rounded.photo}"
  photo-frame:
    rounded: "{rounded.photo}"
    aspectRatio: "3 / 2 (tall 4 / 5, wide 21 / 9)"
  rule-top-amber:
    borderTop: "2px solid {colors.amber}"
---

# Lifora: Our Garden

## Overview

Lifora is a healthcare service first. The garden is its voice: the website is "Our Garden", and the people who finish the programme are "Our Flowers". The design has to feel cinematic and alive without ever feeling unserious about medicine.

The site is one continuous page that moves between two moods as you scroll:

- **Forest mode** is dark, immersive and nocturnal. It is used for the landing (the 3D night valley full of flowers) and the story sections. Light comes from the flowers themselves.
- **Cream mode** is warm, calm and editorial, like a well-set book. It is used wherever the reader needs to trust and act: the medical approach, the team, how it works, and contact.

The change between moods is a slow drift of the page background (about 1.4 s), never a hard edge. A section declares its mood with `data-tone`; the page reads whichever section sits at the middle of the screen.

**Key characteristics**

- Deep forest green (`{colors.forest}`) and warm paper (`{colors.paper}`) are the two floors. Everything else is accent.
- Colour comes from flowers: coral, blush, violet and amber appear as petals, glows and small marks, never as big filled panels.
- Large Cormorant Garamond headlines at weight 500, Jost for everything small.
- One idea per screen. Most screens hold a label, one sentence and at most one short line under it.
- The logo is the only navigation. Tap it and a transparent glass bar opens outward around it.
- Generous radius (22 to 28 px) on the few surfaces that exist, hairline borders instead of shadows.

## Colors

### Forest mode
- **Forest** (`{colors.forest}`, #0B1912): page background for story sections.
- **Forest night** (`{colors.forest-night}`, #030504): the valley stage behind the 3D opening.
- **Forest raised** (`{colors.forest-raised}`, #13261B): photo placeholders and the rare raised surface in the dark.
- **On forest** (`{colors.on-forest}`, #F5EFE2): headlines and body on dark.
- **On forest muted** (`{colors.on-forest-muted}`, #AEBBB2): leads and secondary text on dark.
- **Forest line** (`{colors.forest-line}`): hairlines on dark.

### Cream mode
- **Paper** (`{colors.paper}`, #FBF7F0): the default floor.
- **Cream** (`{colors.cream}`, #F5ECDD), **Sage** (`{colors.sage}`, #ECF2EC), **Dawn** (`{colors.dawn}`, #F8EEE8): soft tones the background can drift to. They are moods, not blocks: never give a section a visibly different box colour.
- **Card** (`{colors.card}`, #FFFDF9): the only "card white", used for the mail card and link tiles.
- **Deep green** (`{colors.deep-green}`, #063F3C): headlines on light, the WhatsApp card, hover fill of link tiles. This is the brand's anchor colour.
- **Ink** (`{colors.ink}`, #1E2E2C): body text. **Muted** (`{colors.muted}`, #5A6764): leads and supporting text.
- **Line** (`{colors.line}`, #E3D8C6): every divider and border on light.

### Flower accents
- **Amber** (`{colors.amber}`, #D9A13A): the main accent. Step numbers, top rules on team and "grows" items, focus rings, progress bars. On light backgrounds use **Amber ink** (`{colors.amber-ink}`, #8A5E12) for any amber text; on forest use **Amber glow** (`{colors.amber-glow}`, #E2B45A).
- **Coral** (`{colors.coral}`, #FF856B), **Blush** (`{colors.blush}`, #D9779A), **Violet** (`{colors.violet}`, #8F5CFA): petals in the valley, illustration fills, a single glowing word on forest, small dots and marks. They are never used for body text on paper, because they do not reach readable contrast there.
- **Leaf** (`{colors.leaf}`, #2E9469): stems, leaves and success states.

## Typography

### Families
- **Display: Cormorant Garamond** 500, plus italic 500. All headings, statements, story lines, big numbers, link-tile titles.
- **Text: Jost** 400 / 500 / 600. Body, leads, labels, the nav bar, captions, buttons.

Both load from Google Fonts with `display=swap`. Fallbacks: Georgia for display, Futura / Avenir Next / system-ui for text.

### Hierarchy
| Role | Token | Size (fluid) | Notes |
| --- | --- | --- | --- |
| Hero wordmark | `{typography.display-hero}` | 51 to 120 px | Line height 0.95, slight positive tracking |
| Statement | `{typography.display-statement}` | 42 to 96 px | One sentence per screen |
| Heading 2 | `{typography.heading-2}` | 35 to 64 px | |
| Heading 3 | `{typography.heading-3}` | 26 to 37 px | |
| Story line | `{typography.scene}` | 27 to 46 px | Max 24 characters wide per line feel, `max-width: 24ch` |
| Lead | `{typography.lead}` | 18 to 22 px | `max-width: 34ch`, muted colour |
| Body | `{typography.body}` | 16 to 18 px | Line height 1.7 |
| Label | `{typography.label}` | 13 to 14 px | Uppercase, 0.22em tracking, amber ink |

### Principles
- Big type, few words. If a screen needs more than about 25 words, split it into two screens.
- Use the italic for the single word that carries the feeling (`<em>`), coloured amber ink on light and amber glow on forest.
- `text-wrap: balance` on all headings.
- Never set display type in bold. Weight comes from size.

## Layout

- Container `{spacing.container}` (1120 px), narrow `{spacing.container-narrow}` (760 px) for statements and FAQs.
- Side gutter at least 20 px and respects safe-area insets.
- Sections are separated by air, not boxes: `{spacing.section}` vertical padding. A "tall" screen is at least 92vh.
- Centre-aligned statements; three-column grids (trio, whole, team, grows) collapse to one column under 760 to 820 px.
- Split layouts (photo beside text) alternate sides with `.flip` and stack under 820 px.
- Scroll-pinned sequences (the tangle of problems, the scroll-drawn journey) use a tall track with a sticky 100vh stage.

## Elevation & Depth

Depth comes from light and blur, not shadows.
- Forest mode: a radial vignette darkens the edges; a soft dark halo sits behind the wordmark so it reads over the flowers; flowers glow and use a tilt-shift blur.
- Cream mode: flat. Hairline borders (`{colors.line}`) and gentle hover lifts (`translateY(-3px to -4px)`).
- The only drop shadow is under the glass logo dock (`0 8px 30px rgba(0,0,0,.08)`, .25 on forest).
- Photos get a slow parallax (scale 1.08, translateY driven by scroll).

## Shapes

- `{rounded.photo}` 28 px: photo frames and contact cards.
- `{rounded.card}` 22 px: link tiles.
- `{rounded.pill}`: the logo dock.
- `{rounded.sm}` 8 px: focus rings.
- Rules: 1 px hairlines for lists, a 2 px amber top rule to head a column item.

## Components

### Logo dock (the only navigation)
A fixed, centred glass pill at the top. At rest it shows only the Lifora symbol. Tapping it opens the bar outward around the logo, revealing small uppercase Jost links (`{typography.nav}`) one after another. The glass is translucent paper on light and translucent forest on dark (`{component.logo-dock}`, `{component.logo-dock-forest}`). It stays hidden during the opening valley and appears once the opening has mostly scrolled away. No hamburger icon, no full header strip.

### Opening (home)
A 3D night valley of glowing flowers on `{colors.forest-night}`, the emblem and wordmark centred in `{colors.on-forest}`, a thin animated scroll cue. Scrolling dissolves it through a "dawn" gradient into the page.

### Statements and story scenes
One sentence in display type, optional lead underneath. Story scenes are paragraphs set at `{typography.scene}` size.

### Lists as type
Topics, steps and outcomes are typographic lists, not cards: big display words, hairlines between rows, two-digit amber step numbers.

### Next links
Every page ends with "where next" tiles (`{component.next-link}`): display-type title, small Jost subline, an amber arrow that nudges right on hover, fill flips to deep green.

### Contact cards
Two large rounded cards: WhatsApp on deep green, email on card white with a hairline. Large display-type numbers with tabular figures.

### Photo frames
Rounded 28 px frames with a soft botanical gradient as placeholder and a small caption. Real photos replace the gradient.

### FAQ
`<details>` rows with display-type questions, a plus/minus in amber ink, hairlines between.

### Footer
Transparent, small muted text, a hairline on top. No dark footer block.

## Do's and Don'ts

### Do
- Let the background drift between moods; declare each section's mood with `data-tone` (`forest`, `paper`, `cream`, `sage`, `dawn`).
- Use forest for feeling (landing, story) and cream for trust (medical, team, contact).
- Keep flowers as the source of colour.
- Keep copy to one idea per screen.
- Keep the garden words: "Our Garden", "Our Flowers", tend, grow, bloom. Keep medical claims plain and exact.
- Respect `prefers-reduced-motion`: reveals and the dock animation switch off, the journey becomes static.

### Don't
- Don't use slide-like colour blocks or boxed sections with their own background.
- Don't add a conventional header, menu strip or hamburger.
- Don't set body text in coral, blush or violet, or use them as large fills.
- Don't use heavy drop shadows, gradients on buttons, or stock medical imagery (stethoscopes, blue crosses).
- Don't crowd a screen with paragraphs or bullet lists.

## Responsive Behavior

- Breakpoints: 720 px (topic rows stack), 760 px (trio, team, contact stack; founders go to two columns), 820 px (split, whole, grows stack).
- On phones the journey drawing is three screens wide and pans as you scroll.
- Touch targets at least 44 px; the dock is 52 px tall.
- Fluid type with `clamp()` everywhere; no fixed pixel headings.
- No horizontal page scroll at any width.

## Iteration Guide

1. Decide the section's mood first (forest or cream), then write one sentence for it.
2. Use the token names above; never add a new hex without adding it here.
3. New accent use? Pick a flower colour and keep it small.
4. Check contrast: text on paper uses ink, muted, deep green or amber ink only; text on forest uses on-forest, on-forest-muted or amber glow.
5. If something needs a box, try a hairline or more air first.

## Known Gaps

- Final illustrations (journey drawing, home and about heroes) and doctor portraits are still placeholders.
- The redrawn sketch from Prakash is not yet in the site.
- Button styles are not formalised because the site uses link tiles and contact cards instead of buttons.
- Motion timings live in `public/assets/css/site.css` and `public/assets/js/site.js`; this file describes intent, not every duration.
