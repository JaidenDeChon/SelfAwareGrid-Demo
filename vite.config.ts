import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

// The site is published at https://jaidendechon.github.io/SelfAwareGrid-Demo/, so every asset URL needs the
// repository name as its base path. Pull-request previews sit one level deeper, under /pr-preview/pr-<number>/,
// and the preview workflow passes that path in through BASE_PATH.
const base = process.env.BASE_PATH || '/SelfAwareGrid-Demo/';

/**
 * GitHub Pages cannot send response headers, so the Content Security Policy goes in a <meta> tag. It is added at
 * build time, after Vite has written the final HTML, so the hash of the inline theme script always matches the
 * script that actually ships. The dev server is left without a policy because Vite injects inline styles and an
 * HMR client there. See docs/security/security-standard.md, "Content Security Policy".
 */
function contentSecurityPolicy (): Plugin {
    return {
        name: 'content-security-policy',
        apply: 'build',
        transformIndexHtml: {
            order: 'post',
            handler (html) {
                const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
                    .map(([, body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);

                const policy = [
                    "default-src 'self'",
                    `script-src 'self' ${inlineScripts.join(' ')}`.trim(),
                    // 'unsafe-inline' covers the noscript fallback's style attribute; no script can be injected
                    // through it, and Vue's :style bindings go through the CSSOM, which CSP does not restrict.
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                    "font-src 'self' https://fonts.gstatic.com",
                    "img-src 'self' data:",
                    "connect-src 'self'",
                    "object-src 'none'",
                    "base-uri 'self'",
                    "form-action 'none'"
                ].join('; ');

                // The policy only covers what comes after it, so it goes straight after the charset declaration.
                const charset = '<meta charset="UTF-8" />';
                if (!html.includes(charset)) {
                    throw new Error('content-security-policy: <meta charset="UTF-8" /> not found in index.html');
                }

                return html.replace(
                    charset,
                    `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`
                );
            }
        }
    };
}

export default defineConfig({
    base,
    resolve: {
        alias: [
            // self-aware-grid's dist/ is CommonJS only, and from an ES module package Vite 8 (like Node) imports that as
            // the whole `module.exports` object instead of the class. The package also ships its TypeScript source,
            // which is a real ES module, so the demo is bundled from that. Only the bare import is redirected; the
            // README import in src/docs.ts is not. Remove this once the package publishes an ES module build.
            { find: /^self-aware-grid$/, replacement: 'self-aware-grid/src/index.ts' }
        ]
    },
    plugins: [vue(), tailwindcss(), contentSecurityPolicy()]
});
