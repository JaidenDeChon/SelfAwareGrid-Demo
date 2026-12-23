# Design audit: SelfAwareGrid demo, 2026-12-22

Audited against [`../design-system.md`](../design-system.md). Code read at `main` `ca783a7`; live site checked at
1280px in light and dark. Accessibility is a separate audit and is only mentioned where a token decides it.

## Result

The site was already tidy: one token layer, light and dark from the same variables, reduced-motion handled
everywhere. The drift was in three places, all fixed in this PR without changing how the page looks:

1. **Components used the brand palette and literal colours directly** (36 palette classes and a `text-white`, 18
   `var(--color-brand-500)` references in scoped CSS, 7 colour literals), so nothing could be retuned per role.
2. **The same markup was written two to five times** (demo intros, lead paragraphs, headings, the grid and its
   cells, the add/remove controls, copy logic, header links).
3. **Motion was 150ms everywhere and 700ms on entrance**, outside the 300ms / 100ms rule.

Decisions D1–D7 (the outline buttons, which came in four looks and four corner sizes, and a handful of smaller
visible inconsistencies) were decided on 2026-12-23 and are applied in this PR.

## Scorecard

| Check | Before | After this PR | Notes |
|---|---|---|---|
| A1 Colour literals in components | 7 | 0 | Logo artwork and the sample CSS snippet are content, not counted |
| A2 Palette classes and `--color-brand-*` in components | 55 | 0 | The accessibility PR already moved the footer link's hover to `ink` |
| A3 Dark-mode patches | 1 | 0 | Hero glow |
| A4 Off-scale spacing | 3 | 1 | Handle grip `gap-[3px]` (hairline detail, kept) |
| A5 Off-scale type | 8 | 1 | Now named tokens; arrow glyph 1.1rem waits on D5 |
| A6 Radius drift | 6 literal radii, 4 button radii | 1 literal, 3 corners | Inline code keeps 0.3rem (text-sized) |
| A7 Z-index | 0 | 0 | Two layers, documented |
| A10 Duplicated markup or logic | 8 patterns | 1 | Bullet list (two uses) left |
| A11 Repeated class piles | 4 outline-button variants | 0 | One `.btn` family |
| A12 Variant misuse | 0 | 0 | One solid primary per view |
| A14 Icons | 1 | 1 | Text arrows on the pad (D5) |
| A15 Motion off the rule | 27 | 0 | Life board fades exempt |
| A16 Unused palette steps | 14 | 14 | Tree-shaken at build; kept so the scales stay whole |
| A17 Static inline styles | 1 | 1 | Arrow pad `grid-area` per button |
| A18 Fonts | 0 | 0 | All requested weights are loaded; fallbacks set |

## Findings

### Broken (fix first)

None. Nothing is unreadable or visibly wrong in either theme.

### In the way (fix next)

| ID | Finding | Where | Status |
|---|---|---|---|
| A2 | Every blue in the UI was `brand-500` written directly: text, fills, borders, rings, tints. Retuning the text blue for contrast would also have changed every fill. | 13 components: 36 classes, 18 `var(--color-brand-500)` in scoped CSS | **Fixed:** `primary`, `brand-text`, `action`, `action-hover`, `ink-on-brand`, `focus-ring` |
| A1 | Text on blue and gold cells was `#ffffff` and a copy of the light `ink` value; the hero button used `text-white`. | `NavigationDemo.vue:217`, `StylingDemo.vue:215,222,227,239,244`, `HeroSection.vue:60` | **Fixed:** `ink-on-brand`, `ink-on-fill`, `accent` |
| A1 | The Life board's cell colour was `brand-500` again as `rgb` channels, repeated in both themes. | `style.css:70,92`, `LifeBoard.vue:93` | **Fixed:** `primary` mixed at `--life-alive-alpha` |
| A3 | The hero glow redefined its whole gradient under `:global(.dark)`. | `HeroSection.vue:108` | **Fixed:** `--glow-core`, `--glow-mid` per theme |
| A10 | Demo intro (eyebrow, title, lead) built by hand three times; lead paragraph five times; section and minor headings four times. | Navigation, Life, Styling demos; Examples, Docs | **Fixed:** `DemoIntro`, `LeadText`, `AppHeading` |
| A10 | Grid and cell styles copied between the two grid demos. | `NavigationDemo.vue:184-211`, `StylingDemo.vue:165-192` | **Fixed:** `.demo-grid`, `.demo-cell` |
| A10 | "Add one / Remove one" with the same limits written twice; clipboard logic twice; header links twice. | Both grid demos; `CodeBlock`, `InstallTabs`; `SiteHeader`, `SiteFooter` | **Fixed:** `CellCountControls`, `useCopy`, `links.ts` |
| A15 | 150ms on every transition and 700ms on the page entrance, against the 300ms (moves) / 100ms (colour) rule. | 26 durations, 1 animation | **Fixed:** `duration-move`, `duration-fade`, easing tokens |
| A11 | Four outline-button looks with different radii, padding, background and hover. | Header, `CodeBlock`, `ResizablePanel`, `.control-button`, arrow pad | **Fixed (D1):** `.btn` family |
| A6 | Corner radii 0.375, 0.5, 0.625 and 0.75rem across buttons of the same kind. | as above | **Fixed (D2):** `rounded-control` (8px), `rounded-panel`, `rounded-full` |

### Taste (tidy when touching the file)

| ID | Finding | Where | Status |
|---|---|---|---|
| A5 | Off-scale sizes written as arbitrary values: code 0.8rem, cell numbers 0.7rem, title leading 1.05, eyebrow tracking 0.2em. | `CodeBlock`, both grid demos, `HeroSection`, three demos | **Fixed:** named tokens, same values |
| A6 | Literal radii `10px`, `0.6rem`, `0.75rem`, `1rem`. | demo cells, `.control-button`, arrow pad, Life panel | **Fixed:** tokens (0.6rem became 0.625rem, a 0.4px change) |
| A4 | `.control-button` padding 0.6rem; arrow pad gap 0.4rem. | `style.css`, `NavigationDemo.vue` | **Fixed:** button sizes; pad gap on the spacing scale |
| — | Styling cells lift on hover, Navigation cells don't. | `StylingDemo.vue` | **Fixed (D3):** one hover in `.demo-cell` |
| — | README headings don't match the heading roles beside them; "Installation" is smaller than "Usage". | `DocsSection.vue` | **Fixed (D4):** `subsection` and `small` |
| A14 | Arrow pad uses text glyphs at 1.1rem rather than the SVG icon style. | `NavigationDemo.vue` | **Fixed (D5):** one SVG arrow, rotated |
| — | Two tint outliers, 14% and 22%. | `InstallTabs.vue`, `NavigationDemo.vue` | **Fixed (D6):** 15% and 25% |
| A1 | `theme-color` is a literal `#0a0a0b` and stays dark in the light theme. | `index.html:6` | **Fixed (D7):** `useTheme` sets it from `--surface` |
| A10 | Bullet list written twice (hero points, Life rules), with different sizes and gaps. | `HeroSection`, `LifeDemo` | Open; share it if a third appears |
| A17 | Arrow pad sets `grid-area` per button inline. | `NavigationDemo.vue:170` | Open; a class per direction would do |
| — | The Styling demo's sample CSS shows `#FFD700`; the demo's own gold is `hsl(51 100% 50%)` (`#FFD900`). | `StylingDemo.vue:62-63` | Open; copy, not UI |

## Worth a look

- **Built on the accessibility PR (#7).** This PR is rebased onto #7, so it carries #7's contrast values under
  the shared role names; the standard's colour table lists them. Two things were added to fit the two together:
  `ink-on-action` (white, the text on the hero button, which #7 wrote as `text-white`), and the hero's
  display-size "Aware" uses `primary` (brand-500, which #7 keeps for it at 3:1) rather than a raw `brand-500`.
  #7's source checks in `tests/accessibility.test.mjs` read headings and colour classes from the markup, so two
  of them were taught about `AppHeading` and `text-primary`; all 26 pass. #7's `.skip-link` now takes its look
  from the button family (D1); its markup is unchanged.
- `tools/social-preview.html` hand-copies the dark tokens and `#007BFF`; it is a standalone render, so that is
  deliberate. It does not use `brand-text` or the new tokens, and doesn't need to.

## What's already right, and should stay

- One token file, semantic surfaces and text levels, light and dark from the same names.
- The first-paint theme script and the remembered toggle; no flash of the wrong theme.
- `prefers-reduced-motion` handled for every transition and the page entrance.
- Hover gated on a real pointer, so a tapped button doesn't stay "hovered" on touch.
- Selection on demo cells driven by data and ARIA attributes, never a bound class, so SelfAwareGrid's own
  classnames survive.
- The syntax palette derived from the two brand hues, and the docs rendered from the package's own README.
- Font weights limited to what each family ships.

## Not checked

- No Figma file or Claude Design history exists for this site.
- Phone widths were read from the code, not screenshotted; the layout rules there are unchanged by this PR.
