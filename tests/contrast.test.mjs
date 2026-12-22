/*
 * Contrast checks for docs/development/accessibility.md, section 9.
 *
 * Reads the colour tokens straight out of src/style.css, resolves var() references, and measures every pair of
 * text and background the site uses, in both themes, with the WCAG 2.2 formula. A token change that breaks AA
 * anywhere fails here, with the pair and the ratio in the message.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../src/style.css', import.meta.url)), 'utf8');

/** Custom properties declared directly inside the first block whose selector matches. */
function block (selector) {
    const start = css.search(selector);
    assert.ok(start !== -1, `style.css has no ${selector}`);
    const open = css.indexOf('{', start);
    let depth = 0;
    let end = open;
    for (; end < css.length; end++) {
        if (css[end] === '{') depth++;
        if (css[end] === '}' && --depth === 0) break;
    }

    const body = css.slice(open + 1, end).replace(/\/\*[\s\S]*?\*\//g, '');
    return Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const palette = block(/@theme\s*\{/);
const light = { ...palette, ...block(/:root\s*\{/) };
const dark = { ...light, ...block(/\n\.dark\s*\{/) };

function hslToRgb (h, s, l) {
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0), f(8), f(4)];
}

/** A token's value as [r, g, b] in 0..1. Understands hsl(), #rrggbb and var(). */
function resolve (theme, value, seen = new Set()) {
    const reference = /^var\((--[\w-]+)\)$/.exec(value);
    if (reference) {
        assert.ok(!seen.has(reference[1]), `circular ${reference[1]}`);
        assert.ok(reference[1] in theme, `unknown token ${reference[1]}`);
        return resolve(theme, theme[reference[1]], new Set([...seen, reference[1]]));
    }

    const hsl = /^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)$/.exec(value);
    if (hsl) return hslToRgb(Number(hsl[1]), Number(hsl[2]), Number(hsl[3]));

    const hex = /^#([0-9a-f]{6})$/i.exec(value);
    if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16) / 255);

    throw new Error(`cannot read colour ${value}`);
}

const token = (theme, name) => resolve(theme, theme[name] ?? `var(${name})`);

const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
};

/** `top` at `alpha` over `bottom`, as Tailwind's `/15` opacity modifiers and color-mix() paint it. */
const over = (top, alpha, bottom) => top.map((c, i) => c * alpha + bottom[i] * (1 - alpha));

const white = [1, 1, 1];

function pairs (theme) {
    const t = (name) => token(theme, name);
    const surfaces = { surface: t('--surface'), panel: t('--panel'), raised: t('--raised') };
    const brand = t('--color-brand-500');
    const gold = t('--color-accent-500');

    const text = [];
    for (const [name, bg] of Object.entries(surfaces)) {
        text.push([`--ink on --${name}`, t('--ink'), bg]);
        text.push([`--ink-muted on --${name}`, t('--ink-muted'), bg]);
        text.push([`--brand-text on --${name}`, t('--brand-text'), bg]);
    }

    text.push(['--brand-text on the selected install tab', t('--brand-text'), over(brand, 0.15, surfaces.raised)]);
    text.push(['--brand-text on a true inspector chip', t('--brand-text'), over(brand, 0.1, surfaces.panel)]);
    text.push(['white on --action', white, t('--action')]);
    text.push(['white on --action-hover', white, t('--action-hover')]);
    text.push(['--ink-on-brand on a blue cell', t('--ink-on-brand'), brand]);
    for (const share of [0.25, 0.5, 0.75]) {
        text.push([`--ink-on-brand on a corner cell ${share * 100}% of the way to gold`, t('--ink-on-brand'), over(gold, share, brand)]);
    }
    text.push(['--ink-on-fill on a gold cell', t('--ink-on-fill'), gold]);

    for (const name of Object.keys(theme).filter((key) => key.startsWith('--code-'))) {
        text.push([`${name} on --raised`, t(name), surfaces.raised]);
    }

    const ui = [];
    for (const [name, bg] of Object.entries(surfaces)) {
        ui.push([`focus outline (--color-brand-500) on --${name}`, brand, bg]);
    }
    ui.push(['selected install tab border on its header', brand, surfaces.raised]);
    ui.push(['active contents bar on --surface', brand, surfaces.surface]);

    return { text, ui };
}

for (const [name, theme] of [['light', light], ['dark', dark]]) {
    test(`Colour (${name}): every text pair meets 4.5:1`, () => {
        const failures = pairs(theme).text
            .map(([label, fg, bg]) => [label, ratio(fg, bg)])
            .filter(([, value]) => value < 4.5)
            .map(([label, value]) => `${label}: ${value.toFixed(2)}`);
        assert.deepEqual(failures, []);
    });

    test(`Colour (${name}): focus and state indicators meet 3:1`, () => {
        const failures = pairs(theme).ui
            .map(([label, fg, bg]) => [label, ratio(fg, bg)])
            .filter(([, value]) => value < 3)
            .map(([label, value]) => `${label}: ${value.toFixed(2)}`);
        assert.deepEqual(failures, []);
    });
}

test('Colour: the hero\'s display-size "Aware" meets 3:1 for large text in both themes', () => {
    for (const theme of [light, dark]) {
        assert.ok(ratio(token(theme, '--color-brand-500'), token(theme, '--surface')) >= 3);
    }
});

/** Prints every measured pair, for updating section 13 of the standard: `node tests/contrast.test.mjs --print`. */
if (process.argv.includes('--print')) {
    for (const [name, theme] of [['light', light], ['dark', dark]]) {
        const { text, ui } = pairs(theme);
        for (const [label, fg, bg] of [...text, ...ui]) console.log(`${name}\t${ratio(fg, bg).toFixed(2)}\t${label}`);
    }
}
