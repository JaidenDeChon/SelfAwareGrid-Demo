# SelfAwareGrid demo: design system

The standard for the demo site of [`self-aware-grid`](https://github.com/JaidenDeChon/SelfAwareGrid). PR design
audits judge changes against this file. The audit that produced it is in
[`audits/2026-12-22-design-audit.md`](audits/2026-12-22-design-audit.md).

## 1. Summary and sources

- **Stack:** Vite 7, Vue 3.5, TypeScript 5.8, Tailwind CSS 4 (lockfile: 4.3.3) through `@tailwindcss/vite`. No
  component library: the system is the token layer in `src/style.css`, a few shared classes there, and the Vue
  components in `src/components/`.
- **Read from:** this repository at `main` `ca783a7` (2026-09-30), and the live site
  (<https://jaidendechon.github.io/SelfAwareGrid-Demo/>) at 1280px in light and dark on 2026-12-22.
- **Package repo:** `JaidenDeChon/SelfAwareGrid` is the library itself and has no UI. Its README is rendered on
  this site's Documentation section, so its headings are covered here (section 4).
- **Not available:** no Figma file is connected; no Claude Design artifacts for this site were found.
- **Shared brand:** the blue is jaiden.dev's `#007BFF` (`hsl(211 100% 50%)`), the gold its counterpart.

## 2. Principles

1. **Two tiers.** Palettes (`brand-*`, `accent-*`) feed semantic tokens. Components and pages use semantic
   tokens only (`bg-primary`, `text-ink-muted`, `var(--line)`), never a palette step or a literal colour.
2. **One place per decision.** A type role, a control, a grid cell or a copy button is defined once and reused.
   If markup or a class string appears a third time, it becomes a component or a shared class.
3. **Both themes from the same tokens.** Dark mode changes token values in `.dark`; components never carry
   `dark:` patches or `:global(.dark)` overrides.
4. **Named values only.** A value that Tailwind's scale lacks gets a name in `@theme` with a comment saying why;
   no arbitrary values (`text-[…]`, `p-[…]`) at call sites.
5. **Motion is quick and purposeful:** about 300ms when something moves, about 100ms when only colour, opacity
   or shadow changes. Every transition respects `prefers-reduced-motion`.

## 3. Colour

### Palettes (primitives, `@theme` in `src/style.css`)

| Palette | Steps | Notes |
|---|---|---|
| `brand` | 50–950, hue 211 | Built around `#007BFF` (500). Feeds `primary`. |
| `accent` | 300–600, hue 51 | The gold. Feeds `accent`. |

Only the steps that semantic tokens or the code palette use reach the built CSS; Tailwind drops the rest.

### Semantic tokens

Defined as plain custom properties in `:root` and `.dark`, mapped to Tailwind colours in `@theme inline`, so
`bg-primary` and `var(--primary)` are the same value.

| Token (utility) | Light | Dark | Use for |
|---|---|---|---|
| `surface` | `hsl(210 40% 98%)` | `hsl(222 33% 6%)` | Page background |
| `panel` | white | `hsl(222 30% 9%)` | Cards, panels, buttons, chips |
| `raised` | `hsl(210 40% 96%)` | `hsl(220 27% 13%)` | Code blocks, idle demo cells, inline code |
| `line` | `hsl(214 25% 88%)` | `hsl(218 22% 19%)` | Every border and divider; the Life board's grid lines |
| `ink` | `hsl(222 47% 11%)` | `hsl(210 40% 98%)` | Primary text |
| `ink-muted` | `hsl(215 16% 42%)` | `hsl(215 18% 62%)` | Body copy, labels, idle controls |
| `primary` | brand-500 | brand-500 | Fills, borders, rings, bullets, decorations, and the hero's display-size "Aware" |
| `brand-text` | brand-700 | brand-400 | Blue *text* at body sizes on a surface (eyebrows, stat values, links) |
| `action` | brand-600 | brand-600 | The solid call-to-action button |
| `action-hover` | brand-700 | brand-700 | Its hover |
| `ink-on-action` | white | white | Text on `action` |
| `ink-on-brand` | `ink-on-fill` | same | Text on the demos' blue cells |
| `accent` | accent-500 | accent-500 | The gold edge cells in the Styling demo |
| `ink-on-fill` | `hsl(222 47% 11%)` | same | Text on the gold and the blue-to-gold corners (dark in both themes) |
| `focus-ring` (CSS only) | `primary` | `primary` | The global `:focus-visible` outline |

`primary`, `brand-text` and `action` are three different blues, each tuned for its own job: fills stay the
brand's own 500, body-size text and the white-on-blue button go darker (lighter in the dark theme) to reach
4.5:1. The values come from the accessibility standard (`docs/development/accessibility.md`, section 13), which
owns them; this standard owns the names and where each is used. Where the two disagree on a value, the
accessibility standard wins and this table follows it.

### Tints of primary

Translucent primary for states, by Tailwind's opacity modifier (`bg-primary/10`) or `color-mix()` in hand-written
CSS. Steps in use: **10** hover wash, **15** selected (active tab, dragging handle), **25** strong hover
(resize handle) and pressed buttons, **40** subtle border (handle, contents hover), **60** selected border and
drag ring. Use only these steps.

### Code and data colours

- **Syntax** (`--code-*`): eight roles, light and dark, hues derived from the two brand hues (comment in
  `style.css`). Applied by `.hljs-*` rules in `@layer components`; no second highlight.js theme.
- **Game of Life cells:** `primary` at `--life-alive-alpha` (0.18 light, 0.26 dark for the hero backdrop). A board
  strengthens itself by overriding that one variable (the demo panel sets 0.85).
- **Hero glow:** `primary` at `--glow-core` and `--glow-mid`, set per theme.

### Fixed artwork

`LogoMark.vue` and `public/favicon.svg` draw the logo in its own fixed colours (`#007BFF` and white). They are
artwork, not themed UI, and stay literal. `tools/social-preview.html` copies the dark tokens by hand because it
renders standalone; change it when the tokens it copies change.

## 4. Typography

**Families** (Google Fonts, linked in `index.html` with `display=swap`; fallbacks in `@theme`):

| Token | Family | Weights loaded | Use |
|---|---|---|---|
| `font-sans` | Afacad Flux | 100–1000 (variable) | Body, UI |
| `font-display` | Idiqlat | 200, 400 only | Headings. Never ask for another weight: the browser would fake it |
| `font-mono` | JetBrains Mono | 400, 600 | Code, eyebrows, labels, stat chips, cell numbers |

**Heading roles** live in `AppHeading.vue` (`variant` sets the look, `level` sets the outline level):

| Variant | Classes | Used for |
|---|---|---|
| `title` | display, 4xl → sm 6xl → lg 7xl, 400, `leading-display` (1.05), tight | Hero title |
| `section` | display, 3xl → sm 4xl, 200, tight | "Examples", "Documentation" |
| `subsection` | display, 2xl → sm 3xl, 200, tight | Each demo's title, "Installation", the README's top-level headings |
| `small` | display, xl, 200, tight | The README's second-level headings |
| `minor` | display, lg, 200, tight | "Rules:", "Resize me!", the Navigation prompt |

README headings arrive as HTML, one level down from the README's own (its `##` renders as h3 and `###` as
h4, so the outline sits under "Documentation"; see `docs.ts`). They are styled in `DocsSection.vue` from the same
tokens to match the roles exactly: h3 takes `subsection`, h4 takes `small`. Keep the two files in step. Each
heading level is clearly smaller than the one above it: `section` (3xl → 4xl), `subsection` (2xl → 3xl), `small`
(xl), `minor` (lg). A new heading picks the role of its level; it never sits at the size of the level above.

**Text roles:**

| Role | Classes | Where |
|---|---|---|
| Lead | `LeadText.vue`: base → sm lg, `leading-relaxed`, `ink-muted`, max 2xl | Demo introductions |
| Hero lead | lg → sm xl, `leading-relaxed`, `ink-muted` | Hero only |
| Body | base, `leading-relaxed`, `ink-muted`; emphasis `font-semibold text-ink` | Lists, README prose |
| Small | sm, `ink-muted` | Helper text, footer |
| Eyebrow | mono xs, uppercase, `tracking-eyebrow` (0.2em), `brand-text` | Above each demo (`DemoIntro.vue`) |
| Label | mono xs, uppercase, `tracking-wider`, `ink-muted` | "Contents" |
| Code | mono, `text-code` (0.8rem), `leading-relaxed` | `CodeBlock.vue` |
| Inline code | mono 0.85em on `raised` | README prose |
| Cell number | mono, `--text-cell` (0.7rem) | Demo cells |
| Stat value | mono xl → sm 2xl, 600, tabular, `brand-text` | `StatChip.vue` |

## 5. Spacing and layout

- **Scale:** Tailwind's 0.25rem step. Hand-written CSS uses `calc(var(--spacing) * n)` or a theme token.
- **Page gutter:** `.shell`: max 72rem, 1rem padding, 2rem from `sm`.
- **Below the hero:** a two-column grid from `lg` (`13rem` contents rail, `minmax(0, 1fr)` content, `gap-10`).
  The rail is sticky at `top-24`; below `lg` it collapses behind a "Contents" toggle.
- **Section rhythm:** each demo and the docs section `py-14` → `sm:py-20`, separated by `<hr class="border-line">`.
  Hero `py-16` → `sm:py-24` → `lg:py-28`. Anchors use `scroll-mt-20` (sections) or `scroll-mt-24` (headings).
- **Inside a demo:** eyebrow → title `mt-3`; title → lead `mt-4`; lead → chips `mt-8`; chips → controls `mt-4`;
  controls → minor heading `mt-8` → content `mt-3`; content → code `mt-6`.
- **Prose width:** `max-w-2xl` for lead and body copy; `max-w-md` for helper text and the install box in docs.
- **Breakpoints:** Tailwind defaults; `sm` (640px) and `lg` (1024px) carry the layout. One custom step,
  `min-[360px]`, shows the header wordmark. Scripts that size the demos read `(max-width: 639px)`, the same edge.

## 6. Radius, elevation, layers, borders

Three corners, set in `@theme`:

| Radius | Value | Use |
|---|---|---|
| `rounded-control` | 0.5rem (8px) | Every control and cell: buttons, tabs, demo cells, inspector flags |
| `rounded-panel` | 1rem | Panels and surfaces: resizable panel, inspector, Life board, code blocks, install box, stat chips |
| `rounded-full` | pill | Chips and pills: the hero badge, bullets, dots, the resize handle's grip |

Controls stay at a modest 8px: rounder than a sharp desktop control, never a pill. Two corners are outside the
scale on purpose: inline code in the README (0.3rem, sized to the text it sits in) and the logo artwork.

- **Elevation:** flat by default. `shadow-sm` on the resizable panel, `shadow-lg` while it is dragged. Selection
  rings are a two-layer `box-shadow` (2px `surface` gap, then 2px `primary`).
- **Layers:** the header is `z-50` (sticky, `bg-surface/80` with `backdrop-blur-md`); the hero backdrop is
  `-z-10`. Nothing else sets a z-index. Add a layer here before using a new value.
- **Borders:** 1px `line` everywhere; the header's bottom border is `line/70`. Selected things swap the border
  for `primary` or hide it under a fill.

## 7. Motion

| Token | Value | Use |
|---|---|---|
| `--duration-move` (`duration-move`) | 300ms | Anything that moves: rotation, translation, the page's entrance |
| `--duration-fade` (`duration-fade`) | 100ms | Colour, background, border, opacity, shadow: anything where nothing moves |
| `--ease-standard` (`ease-standard`) | `cubic-bezier(0.4, 0, 0.2, 1)` | Every UI transition (also Tailwind's default) |
| `--ease-enter` (`ease-enter`) | `cubic-bezier(0.22, 0.61, 0.36, 1)` | The page's first-paint entrance |

Rules:

- Use the tokens: `transition-colors duration-fade` in classes, `var(--duration-fade) var(--ease-standard)` in CSS.
  Tailwind's default duration is set to 100ms, so a bare `transition-colors` is already right, but say it.
- A transition that both moves and changes colour gives each property its own duration.
- Every hand-written transition or animation has a `prefers-reduced-motion: reduce` rule that removes it;
  `scroll-behavior: smooth` is turned off there too.
- **Exempt:** the Game of Life's cell fades (`fadeMs`, 200–260ms). They are tied to the simulation's step timing
  and are content, not UI feedback.

## 8. Iconography

- Inline SVG, 24×24 viewBox, `stroke="currentColor"`, `stroke-width="1.8"`, round caps and joins, no fill.
  Size `h-4 w-4` in controls. Icons take the text colour of their control.
- Decorative icons get `aria-hidden="true"`; an icon-only button carries an `aria-label`.
- No icon library: the page needs four icons (sun, moon, chevron, arrow). Add another as inline SVG in the same
  style. The arrow pad draws one arrow and rotates it for each direction.
- Never use a text glyph (↑, ×, ✓) as an icon: its shape and size change with the font and platform.

## 9. Components

**Shared pieces** (use these rather than rebuilding them):

| Component / class | Purpose |
|---|---|
| `AppHeading.vue` | Every heading role (section 4) |
| `DemoIntro.vue` | A demo's numbered eyebrow, title and lead paragraphs |
| `LeadText.vue` | One lead paragraph |
| `StatChip.vue` | A labelled live number |
| `CellCountControls.vue` | "Add one" / "Remove one" for a demo grid (4–72 cells), with a slot for a hint |
| `ResizablePanel.vue` | A panel with a drag handle, keyboard resize, slider and "fit" button |
| `CodeBlock.vue` | A titled, highlighted, copyable snippet; `max-height` makes it scroll |
| `InstallTabs.vue` | Package-manager tabs over a copyable install command |
| `LifeBoard.vue` | The Game of Life board (hero backdrop and demo) |
| `.demo-grid`, `.demo-cell` | The 56px grid and cell both grid demos build on; demos add only their states |
| `.btn` family | Every button: `btn` plus one look and one size (below) |
| `.shell` | Page gutter and max width |
| `useCopy()` | Copy-to-clipboard with the shared 1.6s "copied" confirmation |
| `src/links.ts` | The package's GitHub and npm links, for header and footer |

**Buttons** are one family in `style.css`: `btn`, one look, one size. All share `rounded-control`, medium weight,
fade transitions and a pointer-gated hover; a disabled button is at 50% opacity.

| Class | Look or size | Used for |
|---|---|---|
| `btn-primary` | `action` fill, `ink-on-action` text, hover `action-hover` | "Try the demo" (one per page) |
| `btn-outline` | `panel` fill, `line` border, `ink` text; hover `primary` border and 10% wash; pressed 25% wash; disabled `ink-muted` text | Every other button |
| `btn-sm` | xs, 30px tall | Copy, "fit", the hero's pause (copy and fit add `font-mono`) |
| `btn-md` | sm, 42px tall | Demo actions, header links, the skip link |
| `btn-lg` | base, 50px tall | The call to action |
| `btn-icon` | square, as tall as `md`; `--btn-icon` sets another side | Theme toggle; arrow pad at 3rem |

The skip link joins the `btn-outline btn-md` selectors in `style.css`, so its markup stays the accessibility
standard's.

Rules: one solid primary button per view; every interactive hover is gated on a real pointer
(`@media (hover: hover)`, which Tailwind's `hover:` already does); the selected state of a demo cell is driven by a
data or ARIA attribute, never a bound class, because SelfAwareGrid writes its own classnames onto the cells. Both
demos' cells share one hover in `.demo-cell`: the border turns `primary` and nothing moves; a filled cell keeps
its fill.

**Not yet shared:** the bullet list (hero points, Life rules) is written twice; make it a component if a third
appears.

## 10. Implementation rules

- **Where tokens live:** `src/style.css`. Palettes, fonts, named sizes, radius, easing in `@theme`; semantic
  colours as plain properties in `:root` and `.dark`, mapped in `@theme inline`; durations and per-theme
  strengths (`--life-alive-alpha`, `--glow-*`) as plain properties.
- **Adding a colour role:** define it in `:root` and, if it differs, `.dark`; map it in `@theme inline`; add a row
  to section 3. Never use a palette step in a component.
- **Adding a size or value Tailwind lacks:** name it in `@theme` with a comment, add it to the relevant table.
- **Scoped CSS** references the plain custom properties (`var(--primary)`, `var(--line)`) and Tailwind's theme
  variables (`var(--text-sm)`, `var(--radius-panel)`, `var(--spacing)`).
- **Not allowed** in components and pages: hex, `rgb()` or `hsl()` literals (except fixed artwork); palette
  classes (`bg-brand-500`, `text-white`); arbitrary values; `dark:` or `:global(.dark)` patches; static inline
  styles; raw `150ms`-style durations.

## 11. Decisions

Jaiden decided D1 to D7 on 2026-12-23. All seven are applied and the sections above describe the result.

- **D1. One button family:** yes. `.btn` with `primary`/`outline` looks and `sm`/`md`/`lg`/`icon` sizes, one
  corner; the skip link uses it (section 9). `lg` keeps the call to action at its own size.
- **D2. Corners:** three steps. Controls and cells get a fine corner, kept at 8px ("not too fine"); panels and
  surfaces a softer one; chips stay fully round (section 6).
- **D3. Demo cell hover:** the same on both demos, since both are clickable: border turns `primary`, no lift.
- **D4. README headings:** on the heading roles, each level clearly smaller than the one above (section 4).
- **D5. Arrow pad:** SVG arrows in the icon style (section 8).
- **D6. Tints:** consistent. The 14% ring is 15%, the 22% pressed wash is 25% (section 3).
- **D7. Browser toolbar colour:** follows the theme. `useTheme` copies the current `--surface` into
  `<meta name="theme-color">` on load and on every toggle.

## 12. Change summary

What this standard changed in code (2026-12-22):

- Added semantic colour roles (`primary`, `brand-text`, `action`, `action-hover`, `ink-on-action`,
  `ink-on-brand`, `accent`, `ink-on-fill`, `focus-ring`) and moved every component off `brand-*`, `white` and
  literal colours onto them. Built on top of the accessibility PR (#7), whose values the roles carry.
- Added named values for the off-scale sizes in use (`text-code`, `--text-cell`, `leading-display`,
  `tracking-eyebrow`, `rounded-control`) and the motion tokens; applied the 300ms / 100ms motion rule.
- Replaced the hero glow's dark-mode override and the Life board's duplicate `rgb` channels with per-theme tokens.
- Applied D1 to D7 (2026-12-23): the button family, three corners, one cell hover, README headings on the
  roles, SVG arrows, tints on the scale, and a toolbar colour that follows the theme.
- Shared what was written two to five times: `AppHeading`, `DemoIntro`, `LeadText`, `CellCountControls`,
  `.demo-grid`/`.demo-cell`, `useCopy`, `links.ts`.
