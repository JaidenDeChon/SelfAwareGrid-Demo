# Security standard: SelfAwareGrid demo site

This is the standard the demo site is held to, and the one the PR security audit (`/pr-audits:security-audit`)
reads first. The package itself has its own standard in
[SelfAwareGrid](https://github.com/JaidenDeChon/SelfAwareGrid/blob/main/docs/security/security-standard.md).

## 1. What the site is, and what it trusts

A static Vue 3 + Vite single-page site, published to GitHub Pages at
`https://jaidendechon.github.io/SelfAwareGrid-Demo/` from the `gh-pages` branch. Pull-request previews are published
to the same branch under `pr-preview/pr-<number>/`. There is no backend, no sign-in, no forms, and no data leaves the
browser; the only thing stored is the theme choice in `localStorage` (`sag-demo-theme`).

**The origin is shared.** Every GitHub Pages project site of the account is served from
`jaidendechon.github.io`, so script that runs on this site runs with access to the same `localStorage`, cookies and
service-worker scope as every other one. Script injection here is treated as if it hit all of them.

| Source | Trust | Where it goes |
|---|---|---|
| Hand-written components and snippets in `src/` | Trusted (reviewed in PRs) | Templates, `CodeBlock` |
| `self-aware-grid/README.md` from the npm registry | **Untrusted**: anyone who can publish the package controls it | `src/docs.ts` -> `marked` -> sanitiser -> `v-html` |
| `localStorage` theme value | Untrusted, but compared against a fixed string only | `index.html` theme script, `useTheme` |
| Third-party origins | Google Fonts CSS and font files only | `<link>` in `index.html` |

## 2. Rendering untrusted HTML

1. `v-html` is allowed only for (a) `highlight.js` output, which escapes the code it is given, and (b) the rendered
   README after it has gone through `sanitizeChildren` in `src/sanitize.ts`. Any new `v-html`, `innerHTML` or
   `insertAdjacentHTML` needs the same treatment and a line in this list.
2. `marked` does not sanitise. Its output is parsed with `DOMParser` (which runs nothing) and cleaned with the
   allow-list sanitiser before any of it is serialised into the page.
3. The sanitiser keeps only what markdown produces: headings, paragraphs, lists, emphasis, code, blockquotes,
   tables, rules and links. It removes elements that run, embed or load content (`script`, `iframe`, `img`, `svg`,
   `math`, `style`, `template`, `form`, `object`, `embed`, media and others) with everything inside them, unwraps
   any other unknown element, drops every attribute not on its list, and removes `href`s that are not `http(s):`,
   `mailto:`, in-page or relative.
4. Adding an allowed tag or attribute is a security change: say why in the PR and add a case to the attack list in
   the audit report.
5. URLs built from data (`href`, `src`) are checked for scheme; user or package data is never placed in `style`
   attributes, event handlers or `<script>`.

## 3. Content Security Policy

GitHub Pages cannot send response headers, so the policy is a `<meta http-equiv="Content-Security-Policy">` tag
added at build time by the `content-security-policy` plugin in `vite.config.ts`, which hashes every inline script
in the final `index.html`. The policy:

```
default-src 'self'; script-src 'self' 'sha256-<inline theme script>'; style-src 'self' 'unsafe-inline'
https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:;
connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
```

- No `'unsafe-inline'` or `'unsafe-eval'` in `script-src`. A new inline script is hashed automatically; a new
  external script or origin needs a change to the policy and a reason in the PR.
- `'unsafe-inline'` for styles stays only because of the `<noscript>` fallback's `style` attribute; it cannot run
  script.
- `frame-ancestors`, `report-uri` and other header-only directives are ignored in a meta tag; that is a known gap of
  GitHub Pages hosting. Moving to a host that can send headers (Netlify, Cloudflare Pages) would close it.

## 4. Dependencies

- Runtime: `vue`, `marked`, `highlight.js`, `self-aware-grid`. Each is a direct, well-known package; adding another
  needs a reason in the PR (typo-squat check, maintenance, install scripts).
- The lockfile is committed; CI installs with `npm ci --ignore-scripts`. Nothing in the build needs lifecycle
  scripts. If a future dependency does, allow it explicitly and say so in the PR.
- Advisories in the build toolchain (Vite, Rollup, esbuild) matter for maintainers' machines and CI, not for
  visitors; dev-server advisories are **Should fix**. Advisories in runtime packages that reach the page are
  **Blocker** when exploitable from the README or other untrusted input.
- Dependabot keeps npm packages and Actions current (`.github/dependabot.yml`).

## 5. CI and deployment

1. Every workflow declares top-level `permissions:` with the least it needs: `contents: read` for Build;
   `contents: write` (and `pull-requests: write` for previews) only where a job publishes to `gh-pages` or, in
   Dependabot auto-merge, merges a pull request.
2. `actions/checkout` runs with `persist-credentials: false`, so the write token is never on disk while
   dependencies are installed and built. The deploy actions receive the token through their own `token` input.
3. Third-party actions are pinned to a full commit SHA with the version in a comment; first-party `actions/*` may
   use a major tag.
4. Previews run on `pull_request` (never `pull_request_target`) and only for branches in this repository, so a fork
   never gets a write token. Untrusted event text is never interpolated into `run:`.
5. Previews share the production origin. Only people with write access can open a same-repository PR, so that is
   accepted; anyone given write access can publish script to `jaidendechon.github.io` through a preview.
6. **GitHub settings (owner turns these on):** a ruleset on `main` requiring a pull request and the `build` and
   `preview` checks, blocking force-pushes and deletion; "Allow auto-merge" in Settings > General; a ruleset on `gh-pages` blocking deletion and force-pushes by anyone but
   the Actions bot; secret scanning with push protection; Dependabot alerts and security updates; private
   vulnerability reporting; "Enforce HTTPS" on in Pages settings.
7. Dependabot auto-merge (`.github/workflows/dependabot-auto-merge.yml`) runs on `pull_request`, only for pull
   requests opened by Dependabot, and never checks out their code. It turns on GitHub's auto-merge for minor and
   patch updates (majors only if its `AUTOMERGE_MAJOR` switch is `'true'`), so they merge once the required checks
   in item 6 pass. A merge made with `GITHUB_TOKEN` does not start the Deploy workflow, so the workflow uses the
   Dependabot secret `DEPENDABOT_AUTOMERGE_TOKEN` when the owner has set one (see section 6).

## 6. Secrets

The site needs none. The only optional secret is the Dependabot secret `DEPENDABOT_AUTOMERGE_TOKEN` (a
fine-grained token for this repository with Contents and Pull requests read/write), which lets auto-merged updates
deploy; it is stored as a Dependabot secret, never committed. `.env*` files are ignored, and any `VITE_*` variable ends up in public JavaScript, so nothing
secret may ever be put in one.

## Severity mapping for audits

- **Blocker:** a new HTML sink without the sanitiser; a sanitiser change that lets an event handler, `javascript:`
  URL or active element through; `'unsafe-inline'`/`'unsafe-eval'` in `script-src`; `pull_request_target`; PR code
  reaching a write token; a committed secret.
- **Should fix:** an unpinned third-party action; a workflow missing `permissions:`; `persist-credentials` left on in
  a write job; a new third-party origin; toolchain advisories.
- **Consider:** hardening with no current path to harm.
