/**
 * Allow-list sanitiser for the rendered README.
 *
 * The docs section renders the package's README with `marked` and inserts the result with `v-html`. `marked` does
 * not sanitise: raw HTML in the markdown (an `<img onerror>`, an `<iframe srcdoc>`, an `on*` attribute) and
 * `javascript:` links pass straight through. The README arrives from the npm registry, so whoever can publish
 * `self-aware-grid` could otherwise run script on this origin, which every github.io page of this account shares.
 *
 * Only the elements and attributes that markdown itself produces are kept. Anything else is unwrapped (its text
 * stays, the tag goes), and elements that can carry or load active content are removed with everything inside them.
 * See docs/security/security-standard.md, "Rendering untrusted HTML".
 */

const ALLOWED_TAGS = new Set([
    'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'LI', 'OL',
    'P', 'PRE', 'S', 'STRONG', 'TABLE', 'TBODY', 'TD', 'TH', 'THEAD', 'TR', 'UL'
]);

// Removed along with their contents: they run, embed or load something, or hold markup that is parsed later.
const DROPPED_TAGS = new Set([
    'AUDIO', 'BASE', 'BUTTON', 'CANVAS', 'EMBED', 'FORM', 'FRAME', 'FRAMESET', 'IFRAME', 'IMG', 'INPUT', 'LINK',
    'MATH', 'META', 'NOSCRIPT', 'OBJECT', 'PICTURE', 'PORTAL', 'SCRIPT', 'SELECT', 'SOURCE', 'STYLE', 'SVG',
    'TEMPLATE', 'TEXTAREA', 'TRACK', 'VIDEO'
]);

const ALLOWED_ATTRIBUTES: Record<string, ReadonlySet<string>> = {
    A: new Set(['href', 'title']),
    CODE: new Set(['class']),
    OL: new Set(['start']),
    TD: new Set(['align']),
    TH: new Set(['align'])
};

/** Links may be absolute http(s) or mailto, an in-page anchor, or a relative path with no scheme at all. */
export function isSafeHref (href: string): boolean {
    // Browsers ignore ASCII whitespace and control characters inside a scheme, so strip them before checking.
    const value = href.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');

    if (/^(https?:|mailto:)/i.test(value)) return true;

    // No scheme: "#anchor", "./file", "/path", "path". A colon before any "/", "?" or "#" would be a scheme.
    return !/^[^/?#]*:/.test(value);
}

function cleanAttributes (element: Element): void {
    const allowed = ALLOWED_ATTRIBUTES[element.tagName];

    for (const attribute of [...element.attributes]) {
        const name = attribute.name.toLowerCase();

        if (!allowed?.has(name)) {
            element.removeAttribute(attribute.name);
            continue;
        }

        if (name === 'href' && !isSafeHref(attribute.value)) element.removeAttribute(attribute.name);
        if (name === 'class' && !/^language-[\w-]+$/.test(attribute.value)) element.removeAttribute(attribute.name);
        if (name === 'start' && !/^\d{1,6}$/.test(attribute.value)) element.removeAttribute(attribute.name);
        if (name === 'align' && !/^(left|right|center)$/i.test(attribute.value)) element.removeAttribute(attribute.name);
    }
}

/** Sanitises `root`'s descendants in place. `root` itself is left as it is. */
export function sanitizeChildren (root: ParentNode): void {
    for (const node of [...root.childNodes]) {

        if (node.nodeType === Node.TEXT_NODE) continue;

        if (node.nodeType !== Node.ELEMENT_NODE) {
            // Comments, processing instructions and the like.
            node.parentNode?.removeChild(node);
            continue;
        }

        const element = node as Element;
        const tag = element.tagName.toUpperCase();

        if (DROPPED_TAGS.has(tag)) {
            element.remove();
            continue;
        }

        // Sanitise depth-first, so an unwrapped element hands over children that are already clean.
        sanitizeChildren(element);

        if (!ALLOWED_TAGS.has(tag)) {
            element.replaceWith(...element.childNodes);
            continue;
        }

        cleanAttributes(element);
    }
}
