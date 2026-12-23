# Accessibility standard

The demo site targets **WCAG 2.2 Level AA**, in light and dark themes, at every width from 320 px up. This
document is the site's own standard: it records how the site already meets AA, cleans up the places where it
did not, and is what pull-request audits judge changes against. Visual design is out of scope except where AA
constrains it (contrast, focus visibility, target size, motion).

Where this document and WCAG disagree, WCAG wins and this document is wrong; fix it.

## 1. Scope

- **The demo site** (this repository): every component in `src/`, plus `index.html`.
- **The package's README**, because `src/docs.ts` renders it as the Documentation section. Its wording stays
  verbatim; this site controls only how it is marked up (section 3).
- **The `self-aware-grid` library itself** draws nothing and adds no ARIA; it only measures the grid and writes
  classnames. Section 12 says what that means for anyone using it, this site included.
- Not covered: `tools/social-preview.html`, which is a page Playwright screenshots to make the share card and
  is never served.

## 2. How this is checked

| Check | How | When |
| --- | --- | --- |
| Source checks | `npm run test:a11y` (`tests/accessibility.test.mjs`, Node's own test runner, no packages) | Every pull request, in the Build workflow |
| Contrast | `tests/contrast.test.mjs`, in the same run: every text and indicator pair from section 9, both themes | Every pull request, in the Build workflow |
| Type-check and build | `npm run build` | Every pull request, in the Build workflow |
| Manual pass | Sections 13 and 14 | Before merging any change to markup, colour, motion or keyboard behaviour |

The source checks read the files as text. Each test names the section it enforces. They catch the mistakes that
are easy to reintroduce without noticing, not everything: a rule marked **(test)** below is enforced by them,
and everything else needs the manual pass.

## 3. Page structure

- `index.html` keeps `lang="en"` on `<html>` and a descriptive `<title>` **(test)**. The page is a single
  route, so the title never changes.
- **Landmarks.** One `<header>` (the site header), one `<main>` **(test)**, one `<footer>`. There are two
  `<nav>` elements, the contents rail ("Page contents") and the footer ("Project links"), so every `<nav>`
  carries an `aria-label` **(test)**. The header's GitHub and npm links are not a navigation region and stay
  out of a `<nav>`.
- **Skip link.** The first focusable element is "Skip to main content" (`.skip-link` in `style.css`), visually
  hidden until focused, pointing at `<main id="main" tabindex="-1">` **(test)**. The `tabindex="-1"` lets the
  link move focus as well as scroll; it never puts `<main>` in the tab order.
- **Headings.** One `h1`, the hero's "SelfAwareGrid" **(test)**. Below it the outline is:
  - h2 **Examples** → h3 per example (Navigation, Game of Life, Styling) → h4 for a sub-heading inside one.
  - h2 **Documentation** → h3 **Installation** and the README's own `##` headings → h4 for its `###`.

  The README is written with `##` and `###` because on GitHub it starts under its own `#`. Here it sits inside
  the Documentation h2, so `src/docs.ts` renders `##` as `h3` and `###` as `h4` **(test)**; the styles in
  `DocsSection.vue` target `h3` and `h4` to keep the look. The eyebrow lines ("01 — Navigation") are `<p>`, not
  headings. Heading size comes from classes, level from structure.
- **Lists.** Bulleted copy (hero points, Game of Life rules, README lists) is a real `<ul>`; the bullet dots
  drawn with a `<span>` are `aria-hidden="true"`.

## 4. Names, images and links

- **Icon-only controls** carry an `aria-label` **(test)**: the theme toggle ("Switch to light theme" /
  "Switch to dark theme"), the arrow pad ("Move up" and so on). A control with visible text is named by that
  text.
- **Label in name (SC 2.5.3).** Where an `aria-label` replaces visible text, it starts with that text, so voice
  control matches it: "SelfAwareGrid, back to top", "Cell 4" over a visible "4", "Inspect cell 4" over "4",
  "Copy: npm install self-aware-grid" over that command.
- **SVG.** Every inline `<svg>` is either `aria-hidden="true"` or `role="img"` with an `aria-label` **(test)**.
  `LogoMark.vue` is decorative unless given a `label`; everywhere it appears today it sits beside the word
  "SelfAwareGrid" or inside a link that is already named, so no instance passes one.
- **The Game of Life boards.** The hero backdrop is decorative and `aria-hidden`. The demo board is
  `role="img"` with a label saying what it is. Its cells are never exposed individually.
- **Links that open a new tab** say so with visually hidden text, " (opens in a new tab)" **(test)**. Links that
  stay in the tab (jaiden.dev in the footer's credit line, in-page anchors) do not.
- **Copy buttons.** Every code block's "copy" button is described by that block's header
  (`aria-describedby`), so a screen reader can tell the page's many copy buttons apart.
- Images: the site has no `<img>` today. Any added one needs `alt`, empty for decoration.

## 5. Keyboard and focus

- Everything works with a keyboard alone. No positive `tabindex` **(test)**.
- **Focus indicator.** The global `:focus-visible` rule draws a 2 px `--color-brand-500` outline with a 2 px
  offset. It meets 3:1 against every surface in both themes (section 9). No component removes it: no
  `outline-none`, `outline-0` or `outline: none` anywhere **(test)**, with one exception, `main:focus`, which only
  the skip link focuses and where an outline round the whole page tells nobody anything. A component may add to
  the outline (the install command's ring), never replace it.
- **Focus not obscured (SC 2.4.11).** The header is sticky and 4rem tall, so `html` has
  `scroll-padding-top: 5rem` **(test)**: a focused element or a `#fragment` target scrolls to below the header,
  not under it. Section `scroll-margin-top` values stay as they are.
- **Roving tabindex.** A set of related items that arrow keys move between has one tab stop, on the current item:
  - The navigation demo grid: only the selected cell has `tabindex="0"` **(test)**; arrow keys move between cells
    using the library. The grid is a `role="group"` named "Navigation demo grid" and described by the heading
    above it, which says how to use it **(test)**.
  - The install tabs: see section 6.
- **Scrollable regions.** A code block that scrolls in either direction is focusable (`tabindex="0"`),
  `role="region"` and named by its header, so a keyboard user can scroll it **(test)**. Whether it scrolls is
  measured (`CodeBlock.vue`, re-measured on resize), so short snippets that fit add no tab stop.
- **Dragging (SC 2.5.7).** The resize handle can be dragged, and also has two single-pointer alternatives: the
  range slider under each panel and the "fit" button. The handle itself takes ← and → (16 px; 64 px with Shift),
  Home and End.

## 6. Widgets

Native elements first: `<button>` for actions, `<a href>` for navigation, `<input type="range">` for a value. A
custom widget follows its WAI-ARIA Authoring Practices pattern exactly.

- **Tabs** (the package-manager picker, `InstallTabs.vue`) **(test)**:
  - `role="tablist"` with an `aria-label`; each tab `role="tab"` with `aria-selected` and `aria-controls`;
    the panel `role="tabpanel"` with `aria-labelledby` pointing at the selected tab.
  - One tab stop: the selected tab has `tabindex="0"`, the others `-1`. ← and → move and select (wrapping),
    Home and End jump to the ends. Selection follows focus.
  - Ids come from `useId()`, because the component is on the page twice.
  - The selected tab shows a border as well as a tint, so the selection is not conveyed by colour alone.
- **Toggle buttons** use `aria-pressed` (the styling demo's cells). Their name does not change with the state.
- **Play/pause buttons** change their visible text ("Pause" / "Play"), which is their name, and do not use
  `aria-pressed`.
- **Disclosure** (the contents rail's "Contents" button below the `lg` breakpoint): `aria-expanded` and
  `aria-controls` pointing at the list **(test)**.
- **Separator** (the resize handle): `role="separator"`, `aria-orientation="vertical"`, focusable, with
  `aria-valuenow` as a percentage, `aria-valuemin` set to the narrowest share it can actually reach, and
  `aria-valuetext` in pixels and percent **(test)**. The slider beside it carries the same `aria-valuetext`.
- **Disabled buttons** use the `disabled` attribute ("Add one" at the maximum, "Remove one" at the minimum).

## 7. Announcements

Changes the reader caused but that happen away from focus are read out through a visually hidden
`aria-live="polite"` paragraph in the same component **(test)**:

| Change | Message |
| --- | --- |
| A copy succeeds (install command or any code block) | "Copied to clipboard" |
| The arrow pad moves the selection (focus stays on the pad) | "Cell 7 selected" |
| A styling-demo cell is pressed | "Cell 7: row 1, column 3, isBottomRow" (or "No cell selected") |

Changes that track continuous input or run on a timer are **not** announced, because they would drown
everything else out: the column and row counts while resizing, the inspector while resizing, the Game of Life
population and generation **(test)**. They are readable on demand.

## 8. Motion

- **Pause, stop, hide (SC 2.2.2).** Both Game of Life boards run until the page closes, so each has a
  pause control **(test)**: "Pause background animation" at the end of the hero, and "Pause" beside "Start over
  with a random seed" in the Game of Life example. The boards also stop while off screen or in a hidden tab.
- **Reduced motion.** With `prefers-reduced-motion: reduce`:
  - both boards start paused, and their buttons read "Play", so the reader can still choose to watch **(test)**;
  - every CSS transition and animation that moves something is turned off in the same file that declares it
    **(test)**: the page fade-in, the cell fades, the hover lift, button transitions;
  - smooth scrolling is off: in CSS through `scroll-behavior`, and in script `scrollIntoView` checks the query
    and never passes `behavior: 'smooth'` unconditionally **(test)**.
- Nothing flashes. Colour-only transitions of 150 ms on hover are fine.

## 9. Colour and contrast

AA must hold for **every** pair of text and background, and every control boundary or state indicator that is
needed to use the control, in **both themes**:

- Text: 4.5:1. Large text (24 px and up, or 18.66 px and up at weight 700): 3:1.
- Focus indicators, state indicators (selected tab, active contents entry, active cell) and the parts of a
  control needed to see it: 3:1 against what is next to them.
- Colour is never the only cue (SC 1.4.1): the selected tab has a border, the active contents entry has a bar and
  `aria-current`, the inspector says `true` and `false` in words.

All colours come from tokens in `src/style.css`. Components never hard-code a text colour **(test)**. The
colour roles below exist so that a contrast fix is one change per theme, not one per component:

| Role | Used for |
| --- | --- |
| `--ink`, `--ink-muted` | Body text and secondary text on `--surface`, `--panel`, `--raised` |
| `--brand-text` (`text-brand-text`) | Brand-blue text below large-text size: eyebrows, the readout numbers, the inspector, the selected install tab, the footer's jaiden.dev link, the copy hint on hover. Raw `text-brand-500` is allowed only for the hero's display-size "Aware" **(test)** |
| `--action`, `--action-hover` (`bg-action`) | The filled "Try the demo" button, which carries white text |
| `--ink-on-brand` | Text on the demos' brand-blue cells (top row, left column, the selected navigation cell) and on the blue-to-gold corner cells |
| `--ink-on-fill` | Text on the demos' gold cells. The same in both themes, as the cells are |
| `--code-*` | Syntax highlighting, on `--raised` |
| `--line` | Dividers and decorative borders. It is below 3:1 by design and must never be the only thing that shows where a control is or what state it is in |

Measured values are in section 13; the contrast test re-measures every pair on each run.

The demos' blue and gold cells (`--color-brand-500`, `--color-accent-500`) are what the styling example is
demonstrating, so their fills stay; the text on them is what must pass.

## 10. Target size

Every pointer target is at least 24 by 24 CSS px (SC 2.5.8). Current sizes: control buttons ≥ 36 px tall, the
theme toggle 36 px, arrow pad 48 px, demo cells 56 px, install tabs 24 px tall, header links 30 px, copy and "fit" buttons 26 px or more, contents links
24 px. Inline links in a sentence are exempt but still get comfortable line height.

## 11. Reflow, zoom and text spacing

- At 320 px wide nothing scrolls sideways except code blocks, which are allowed to (SC 1.4.10 exempts code), and
  which are then focusable (section 5). The header drops the wordmark below 360 px.
- Text resizes to 200% without loss; nothing sets a fixed height on text containers except the demo cells, whose
  one- or two-digit labels have room.
- The theme follows the operating system until the reader picks one; the choice is stored. Both themes meet this
  standard.

## 12. Using the library accessibly

`self-aware-grid` measures a grid and adds classnames (`self-aware-grid__child--is-top-row` and so on). It adds no
roles, labels or keyboard handling, and it never reorders children, so DOM order, reading order and visual order
stay the same (SC 1.3.2, 2.4.3). When building on it:

- A positional classname is styling. Anything it conveys that matters (for example "this is a header cell")
  also needs to be in text or ARIA.
- For arrow-key navigation, use a roving tabindex as the navigation demo does: one tab stop, arrows move it, focus
  follows. Name the group and say how to use it.
- If the grid is really a two-dimensional data table, `role="grid"` with rows is the right pattern; a reflowing
  list of tiles, like this demo's, is a group of buttons instead, because its rows change with the width.
- Do not use CSS `order` or `grid-auto-flow: dense` on a SelfAwareGrid, since the library's positions are DOM
  positions.

## 13. Measurements and open items

### Contrast

Measured from the tokens in `src/style.css` with the WCAG 2.2 formula by `tests/contrast.test.mjs`, which fails
if any pair drops below its minimum **(test)**. Run `node tests/contrast.test.mjs --print` to list every pair.

| Pair | Light | Dark | Needs |
| --- | --- | --- | --- |
| `--ink` on surface / panel / raised | 17.09 / 17.90 / 16.31 | 18.52 / 17.56 / 15.91 | 4.5 |
| `--ink-muted` on surface / panel / raised | 5.40 / 5.65 / 5.15 | 6.88 / 6.52 / 5.91 | 4.5 |
| `--brand-text` on surface / panel / raised | 6.71 / 7.03 / 6.41 | 7.16 / 6.79 / 6.15 | 4.5 |
| `--brand-text` on the selected tab's tint | 5.32 | 5.20 | 4.5 |
| White on `--action` / `--action-hover` | 5.14 / 7.03 | 5.14 / 7.03 | 4.5 |
| `--ink-on-brand` on a blue cell | 4.51 | 4.51 | 4.5 |
| `--ink-on-brand` across a blue-to-gold corner (25 / 50 / 75%) | 5.22 / 6.79 / 9.34 | same | 4.5 |
| `--ink-on-fill` on a gold cell | 12.91 | 12.91 | 4.5 |
| Lowest `--code-*` on raised | 4.62 (numbers, comments) | 4.69 (comments) | 4.5 |
| Focus outline on surface / panel / raised | 3.79 / 3.97 / 3.62 | 4.89 / 4.63 / 4.20 | 3 |
| Hero "Aware" (display size) on surface | 3.79 | 4.89 | 3 |

Token values, as of 2026-12-22:

- `--brand-text`: `--color-brand-700` in light, `--color-brand-400` in dark. Was `--color-brand-500` in both (3.62–3.97
  light, 3.55–4.20 dark).
- `--action` / `--action-hover`: `--color-brand-600` / `--color-brand-700`. Was 500 / 600 (white on 500 is 3.97).
- `--ink-on-brand`: `--ink-on-fill`, the dark ink the gold cells already used. Was white (3.97 on blue, 2.64 at the
  middle of a corner).
- Light syntax colours darkened by 1–4 lightness points (strings 34→30%, numbers 42→38%, functions 32→31%,
  comments 46→45%); dark comments lightened 52→55%. Hues are unchanged.

`--ink-on-brand` on a blue cell has the least headroom (4.51). Do not lighten `--color-brand-500` or the ink
without re-running the check.

### Open items

None at AA from the 2026-12-22 audit. Not checked by machine, and so part of the manual pass: screen-reader
output, the deploy preview at 320 px and at 200% zoom, and the reduced-motion start state.

## 14. Manual pass

Before merging a change to markup, colour, motion or keyboard behaviour, in a desktop browser and on a phone:

1. Tab from the address bar: the skip link appears first and lands on the hero; focus is visible on every stop
   and never hides under the header; nothing traps focus.
2. Install tabs: ← → Home End move and select; Tab leaves the list in one step.
3. Navigation demo: arrows move focus; the arrow pad moves the selection and a screen reader reads "Cell N
   selected".
4. Resize handle: arrows and Home/End work; the slider and "fit" work without dragging.
5. Both boards: Pause stops them; with reduced motion turned on in the OS they load paused.
6. Copy buttons: a screen reader says "Copied to clipboard".
7. Both themes at 320 px and at 200% zoom.
8. A screen reader's headings list matches section 3.
