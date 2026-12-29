/*
 * Source checks for the accessibility standard in docs/development/accessibility.md.
 *
 * They read the files as text, so they need no browser and no packages: `npm run test:a11y` runs them with
 * Node's own test runner, and the Build workflow runs them on every pull request. Each test names the section
 * of the standard it enforces. They catch the mistakes that are easy to reintroduce without noticing; they
 * are not a substitute for the manual checks the standard lists.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');

function walk (directory) {
    return readdirSync(join(root, directory)).flatMap((name) => {
        const path = join(directory, name);
        return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
    });
}

const sourceFiles = walk('src').filter((path) => /\.(vue|ts|css)$/.test(path));
const vueFiles = sourceFiles.filter((path) => path.endsWith('.vue'));

/** The `<template>` of a single-file component, or '' if it has none. */
function template (path) {
    const source = read(path);
    const start = source.indexOf('<template>');
    const end = source.lastIndexOf('</template>');
    return start === -1 ? '' : source.slice(start, end);
}

/** The `<style>` blocks of a single-file component, joined. */
function styles (path) {
    return [...read(path).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join('\n');
}

const where = (path) => relative(root, join(root, path));

test('Page structure: the document has a language and a title', () => {
    const html = read('index.html');
    assert.match(html, /<html[^>]*\slang="[a-z-]+"/i, 'index.html must keep lang on <html>');
    assert.match(html, /<title>[^<]+<\/title>/, 'index.html must keep a non-empty <title>');
});

test('Page structure: a skip link leads to <main>, and there is exactly one <main>', () => {
    const app = template('src/App.vue');
    assert.match(app, /<a href="#main" class="skip-link">Skip to main content<\/a>/);
    assert.match(app, /<main id="main" tabindex="-1">/);

    const mains = vueFiles.reduce((count, path) => count + (template(path).match(/<main[\s>]/g)?.length ?? 0), 0);
    assert.equal(mains, 1, 'the page has one <main>');
});

test('Page structure: the page has one h1', () => {
    // Headings are written either as plain tags or through AppHeading's `level` prop (docs/design/design-system.md).
    const h1s = vueFiles.flatMap((path) => (template(path).match(/<h1[\s>]|<AppHeading\b[^>]*:level="1"/g) ?? []).map(() => where(path)));
    assert.deepEqual(h1s, ['src/components/HeroSection.vue']);
});

test('Page structure: the README renders one level below the Documentation h2', () => {
    const docs = read('src/docs.ts');
    assert.match(docs, /demote\(original, depth === 3 \? 'h4' : 'h3'\)/, 'docs.ts must demote ## to h3 and ### to h4');
    assert.doesNotMatch(styles('src/components/DocsSection.vue'), /:deep\(h2/, 'the README has no h2 left to style');
});

test('Page structure: every <nav> is named, because the page has more than one', () => {
    for (const path of vueFiles) {
        for (const [tag] of template(path).matchAll(/<nav\b[^>]*>/g)) {
            assert.match(tag, /aria-label="[^"]+"/, `${where(path)}: ${tag}`);
        }
    }
});

test('Names: every icon-only button and link has an accessible name', () => {
    for (const path of vueFiles) {
        const markup = template(path);
        for (const match of markup.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
            const [, element, attributes, content] = match;
            if (/\saria-label(ledby)?=|\s:aria-label=/.test(attributes)) continue;

            // Bound text ({{ … }}) counts as a name; what is left to catch is a control drawn only with an icon.
            if (/\{\{[\s\S]*?\}\}/.test(content)) continue;

            const text = content.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
            assert.match(text, /[a-z]/i, `${where(path)}: <${element}${attributes.slice(0, 80)}…> has no name`);
        }
    }
});

test('Names: every SVG is either hidden or named', () => {
    for (const path of vueFiles) {
        for (const [tag] of template(path).matchAll(/<svg\b[^>]*>/g)) {
            const hidden = /aria-hidden="true"|:aria-hidden=/.test(tag);
            const named = /role="img"|:role=/.test(tag) && /aria-label|:aria-label/.test(tag);
            assert.ok(hidden || named, `${where(path)}: ${tag.slice(0, 100)}`);
        }
    }
});

test('Names: a link that opens a new tab says so', () => {
    for (const path of vueFiles) {
        for (const match of template(path).matchAll(/<a\b([^>]*target="_blank"[^>]*)>([\s\S]*?)<\/a>/g)) {
            assert.match(match[2], /\(opens in a new tab\)/, `${where(path)}: ${match[1].slice(0, 80)}`);
        }
    }
});

test('Keyboard: no positive tabindex anywhere', () => {
    for (const path of sourceFiles) {
        assert.doesNotMatch(read(path), /tabindex="[1-9]/, where(path));
    }
});

test('Focus: the outline is only removed from <main>, the skip link\'s target', () => {
    for (const path of sourceFiles) {
        const source = read(path);
        assert.doesNotMatch(source, /\boutline-none\b|\boutline-0\b/, `${where(path)} uses an outline-removing class`);

        const removals = [...source.matchAll(/([^{}]+)\{[^}]*outline:\s*(none|0)\b/g)].map((m) => m[1].trim());
        const allowed = path === 'src/style.css' ? ['main:focus'] : [];
        assert.deepEqual(
            removals.map((selector) => selector.split('\n').pop().trim()),
            allowed,
            `${where(path)} removes the focus outline`
        );
    }

    assert.match(read('src/style.css'), /:focus-visible\s*\{\s*outline: 2px solid/, 'the global focus outline stays');
});

test('Focus: the sticky header cannot cover a focused element', () => {
    assert.match(read('src/style.css'), /scroll-padding-top:\s*5rem/);
});

test('Keyboard: a code block that scrolls is focusable and named', () => {
    const block = read('src/components/CodeBlock.vue');
    assert.match(block, /:tabindex="scrolls \? 0 : undefined"/);
    assert.match(block, /:role="scrolls \? 'region' : undefined"/);
    assert.match(block, /:aria-labelledby="scrolls \? labelId : undefined"/);
    assert.match(block, /scrollWidth > element\.clientWidth \|\| element\.scrollHeight > element\.clientHeight/);
});

test('Widgets: tabs follow the ARIA tabs pattern', () => {
    for (const path of vueFiles) {
        const source = read(path);
        if (!source.includes('role="tablist"')) continue;

        assert.match(source, /role="tabpanel"/, `${where(path)}: tabs need a tabpanel`);
        assert.match(source, /:aria-controls=/, `${where(path)}: each tab controls the panel`);
        assert.match(source, /:aria-labelledby=/, `${where(path)}: the panel is named by its tab`);
        assert.match(source, /:tabindex="active === manager\.id \? 0 : -1"/, `${where(path)}: one tab stop (roving tabindex)`);
        for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
            assert.ok(source.includes(key), `${where(path)}: tabs handle ${key}`);
        }
    }
});

test('Widgets: the contents toggle says what it controls', () => {
    const contents = template('src/components/PageContents.vue');
    assert.match(contents, /:aria-expanded="open"\s+:aria-controls="listId"/);
    assert.match(contents, /<ul :id="listId"/);
});

test('Widgets: the resize handle reports a reachable range in words', () => {
    const panel = template('src/components/ResizablePanel.vue');
    assert.match(panel, /role="separator"/);
    assert.match(panel, /:aria-valuemin="minPercentage"/);
    assert.equal(panel.match(/:aria-valuetext="valueText"/g)?.length, 2, 'the handle and the slider both read out pixels');
    assert.match(panel, /type="range"/, 'the slider stays as the single-pointer alternative to dragging (SC 2.5.7)');
});

test('Widgets: the navigation grid is a named, described group with one tab stop', () => {
    const navigation = template('src/components/NavigationDemo.vue');
    assert.match(navigation, /role="group"\s+aria-label="Navigation demo grid"\s+:aria-describedby="hintId"/);
    assert.match(navigation, /:tabindex="activeIndex === index - 1 \? 0 : -1"/);
});

test('Announcements: every copy button and every off-focus change is read out', () => {
    for (const path of vueFiles) {
        const source = read(path);
        if (source.includes('clipboard.writeText')) {
            assert.match(source, /aria-live="polite">\{\{ copied \? 'Copied to clipboard' : '' \}\}/, where(path));
        }
    }

    assert.match(template('src/components/NavigationDemo.vue'), /aria-live="polite">\{\{ announcement \}\}/);
    assert.match(template('src/components/StylingDemo.vue'), /aria-live="polite">\{\{ announcement \}\}/);
});

test('Announcements: the boards\' running counters are not live regions', () => {
    for (const path of ['src/components/StatChip.vue', 'src/components/LifeDemo.vue', 'src/components/LifeBoard.vue']) {
        assert.doesNotMatch(template(path), /aria-live|role="(status|log|timer)"/, where(path));
    }
});

test('Motion: both Game of Life boards can be paused, and start paused under reduced motion', () => {
    const life = read('src/composables/useGameOfLife.ts');
    assert.match(life, /function pause \(\)/);
    assert.match(life, /function play \(\)/);
    assert.match(life, /if \(!reducedMotion\) play\(\);/);

    assert.match(template('src/components/HeroSection.vue'), /@click="backdrop\?\.toggle\(\)"/);
    assert.match(template('src/components/LifeDemo.vue'), /@click="board\?\.toggle\(\)"/);
});

test('Motion: CSS motion stops under reduced motion, and script never forces smooth scrolling', () => {
    for (const path of [...vueFiles, 'src/style.css']) {
        const css = path.endsWith('.css') ? read(path) : styles(path);
        if (/\b(transition|animation)\s*:/.test(css)) {
            assert.match(css, /prefers-reduced-motion:\s*reduce/, `${where(path)} animates without a reduced-motion rule`);
        }
    }

    for (const path of sourceFiles) {
        assert.doesNotMatch(read(path), /behavior:\s*'smooth'/, `${where(path)} smooth-scrolls unconditionally`);
    }
});

test('Colour: components take text colours from the colour roles, not raw values', () => {
    for (const path of vueFiles) {
        const source = read(path);
        assert.doesNotMatch(source, /color:\s*#fff(fff)?\b/i, `${where(path)} hard-codes white text; use --ink-on-brand`);

        // Brand-blue text below large-text size goes through --brand-text. The h1's "Aware" is display-size, so it
        // takes `primary` (brand-500 in both themes), whose 3:1 is checked in contrast.test.mjs.
        assert.doesNotMatch(source, /text-brand-500/, `${where(path)} uses text-brand-500; use text-brand-text`);
        const primaryText = [...source.matchAll(/text-primary\b/g)].length;
        const allowed = path === 'src/components/HeroSection.vue' ? 1 : 0;
        assert.equal(primaryText, allowed, `${where(path)} uses text-primary for text; use text-brand-text`);
    }
});
