<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue';
import { highlight } from '../highlight';

const props = withDefaults(defineProps<{
    code: string;
    /** Header text. In the docs this is the snippet's own leading comment. */
    label?: string;
    lang?: string;
    /**
     * Caps the code area and lets it scroll instead of running down the page. Any CSS length; left off,
     * the block is as tall as its code, which is what every short snippet wants.
     */
    maxHeight?: string;
}>(), {
    lang: 'javascript',
    maxHeight: undefined
});

const rendered = computed(() => highlight(props.code, props.lang));

const labelId = useId();
const heading = computed(() => props.label ?? props.lang);

/*
 * A code block that scrolls, in either direction, has to be reachable by keyboard or a keyboard user can never
 * read the part that is cut off (WCAG 2.2 SC 2.1.1). Long lines scroll sideways on a phone and fit on a desktop,
 * so whether it scrolls is measured, not assumed, and re-measured whenever the block changes size. Only a block
 * that actually scrolls joins the tab order, so the docs' two dozen short snippets do not add two dozen stops.
 */
const pre = useTemplateRef<HTMLElement>('pre');
const scrolls = ref(false);
let observer: ResizeObserver | null = null;

function measure (): void {
    const element = pre.value;
    if (!element) return;
    scrolls.value = element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
}

onMounted(() => {
    measure();
    observer = new ResizeObserver(() => measure());
    if (pre.value) observer.observe(pre.value);
});

onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
});

const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy (): Promise<void> {
    try {
        await navigator.clipboard.writeText(props.code);
        copied.value = true;
        clearTimeout(timer);
        timer = setTimeout(() => { copied.value = false; }, 1600);
    } catch {
        // Clipboard access can be blocked; the code is selectable either way.
    }
}
</script>

<template>
    <div class="w-full min-w-0 overflow-hidden rounded-xl border border-line bg-raised">

        <!-- The copy button lives in its own row rather than floating over the code, which would sit on top of
             long lines once the block scrolls sideways on a phone. -->
        <div class="flex items-start justify-between gap-3 border-b border-line px-4 py-2">
            <span :id="labelId" class="font-mono text-xs leading-relaxed text-ink-muted">{{ heading }}</span>
            <!-- Described by the header, so each of the page's many "copy" buttons says which code it copies. -->
            <button
                type="button"
                class="mt-px shrink-0 rounded-md border border-line bg-panel px-2.5 py-1 font-mono text-xs text-ink-muted transition-colors duration-150 hover:border-brand-500 hover:text-ink"
                :aria-describedby="labelId"
                @click="copy"
            >{{ copied ? 'copied' : 'copy' }}</button>
        </div>

        <p class="sr-only" aria-live="polite">{{ copied ? 'Copied to clipboard' : '' }}</p>

        <!-- eslint-disable-next-line vue/no-v-html -->
        <pre
            ref="pre"
            class="overflow-x-auto p-4 font-mono text-[0.8rem] leading-relaxed text-ink"
            :class="maxHeight ? 'overflow-y-auto' : ''"
            :style="maxHeight ? { maxHeight } : undefined"
            :tabindex="scrolls ? 0 : undefined"
            :role="scrolls ? 'region' : undefined"
            :aria-labelledby="scrolls ? labelId : undefined"
        ><code v-html="rendered"></code></pre>
    </div>
</template>
