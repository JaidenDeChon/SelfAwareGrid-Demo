# Security audit: SelfAwareGrid demo site, 2026-12-22

Scope: the site source (`src/`, `index.html`, `vite.config.ts`, `tools/`), the built output, the GitHub Actions
workflows, the lockfile, and the GitHub repository settings readable through the API. Judged against
[the security standard](../security-standard.md). The package was audited in its own repository.

## Verdict

One real hole: the docs section put the package README, which comes from the npm registry, into the page with
`v-html` and no sanitising, so whoever can publish `self-aware-grid` could run script on `jaidendechon.github.io`.
It is fixed in this PR, along with a Content Security Policy as a second layer and tighter workflows.

| # | Level | Finding | Status |
|---|---|---|---|
| F1 | Should fix | README rendered by `marked` into `v-html` unsanitised (`src/docs.ts`, `DocsSection.vue:21`) | Fixed: allow-list sanitiser |
| F2 | Should fix | No Content Security Policy | Fixed: build-time meta CSP with hashed inline script |
| F3 | Should fix | Deploy and preview jobs hold a `contents: write` token on disk while `npm ci` runs dependency install scripts; `main` has no ruleset, so that token could push to `main` | Fixed: `persist-credentials: false`, `npm ci --ignore-scripts` |
| F4 | Should fix | Third-party actions (`JamesIves/github-pages-deploy-action@v4`, `rossjrw/pr-preview-action@v1`) on movable tags in write jobs | Fixed: pinned to the commits those tags point at today |
| F5 | Should fix | `vite` 7.0.0-7.3.7 (critical, dev-server advisories) and `source-map-js` (high, DoS); both fixable within range | Waiting on a yes to upgrade |
| F6 | Should fix | No rulesets on `main` or `gh-pages`; private vulnerability reporting off | Owner (GitHub settings) |
| F7 | Consider | PR previews are served from the production origin | Accepted, documented (only collaborators can open same-repo PRs) |
| F8 | Consider | No `SECURITY.md`, no Dependabot config, `.env.*` not fully ignored | Fixed in this PR |

## F1 in detail

`src/docs.ts` imports `self-aware-grid/README.md?raw` from `node_modules`, runs it through `marked.parse`, splits the
result with `DOMParser`, and `DocsSection.vue` renders the prose parts with `v-html`. `marked` does not sanitise, so
raw HTML and `javascript:` links in the README reach the page as written. The README is first-party today, but it
crosses a trust boundary: it is whatever the npm registry serves for the pinned version, and Dependabot or a manual
bump pulls a new one in with no review of its markup. `jaidendechon.github.io` is shared by every Pages site of the
account, so script here reaches all of them.

**Proof** (the site's own pipeline, run under jsdom with the site's `marked`): a README containing these lines kept
every one live in the HTML handed to `v-html`:

```
<img src=x onerror="...">            -> kept with its onerror handler
[docs](javascript:...)              -> <a href="javascript:...">
<details open ontoggle=...>         -> kept with ontoggle
<iframe srcdoc="<script>...">       -> kept
```

**Fix:** `src/sanitize.ts`, an allow-list sanitiser run on the parsed document before anything is serialised. It was
checked against 19 payloads (event handlers, `javascript:`/`data:`/`vbscript:` links with mixed case, tabs and
leading spaces, `svg`/`math` mutation tricks, `noscript` and `template` parsing differences, comments, `base`,
`form`, `style` attributes, class-attribute smuggling): none survived. The real README renders byte-for-byte the same
with and without the sanitiser, so the page does not change.

## F2 in detail

GitHub Pages cannot send headers, so a Vite plugin writes a `<meta http-equiv="Content-Security-Policy">` into the
built `index.html` and hashes the inline theme script, so the hash can't drift from the script. `script-src` has no
`'unsafe-inline'`; even if F1's sanitiser were bypassed, an injected handler or script would not run. Verified on
the built output that the only inline script is the theme script and that the bundle uses no `eval` or
`new Function`. Header-only directives (`frame-ancestors`) can't be set this way; that gap is documented.

## Other things checked

- `highlight.js` output (`CodeBlock.vue` `v-html`) escapes its input; the language name comes from a `\w+` match and
  is only used to look up a registered grammar.
- The theme script and `useTheme` only compare the stored value against `'dark'`/`'light'`.
- Preview workflow: `pull_request` (not `pull_request_target`), skipped for forks, `BASE_PATH` built from the PR
  number only. No untrusted event text reaches `run:`.
- `npm ci --ignore-scripts` builds the site cleanly (esbuild and Tailwind's native binaries come as optional
  dependencies, not install scripts).
- No secrets in the repository or workflows; no `VITE_*` variables used.
- `tools/social-preview.mjs` runs only on a maintainer's machine and fetches Google Fonts; nothing from it reaches CI.

## Owner steps

1. **GitHub settings (F6):** ruleset on `main` (require a pull request and the `build` check from the Build workflow, block
   force-pushes and deletion); ruleset on `gh-pages` blocking deletion; secret scanning with push protection;
   Dependabot alerts and security updates; private vulnerability reporting; confirm "Enforce HTTPS" is on in Pages
   settings.
