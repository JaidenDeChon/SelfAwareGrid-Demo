<script setup lang="ts">
import AppHeading from './AppHeading.vue';
import CodeBlock from './CodeBlock.vue';
import InstallTabs from './InstallTabs.vue';
import { docsParts } from '../docs';
</script>

<template>
    <section id="docs" class="scroll-mt-20 border-t border-line py-14 sm:py-20">

        <AppHeading :level="2" variant="section">Documentation</AppHeading>

        <div class="mt-10 min-w-0">
            <AppHeading :level="3" variant="subsection" class="scroll-mt-24">Installation</AppHeading>
            <div class="mt-4 max-w-md">
                <InstallTabs />
            </div>

            <div class="mt-12 space-y-4">
                <template v-for="(part, index) in docsParts" :key="index">
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div v-if="part.kind === 'html'" class="markdown" v-html="part.html"></div>
                    <CodeBlock v-else :label="part.label" :code="part.code" :lang="part.lang" />
                </template>
            </div>
        </div>
    </section>
</template>

<style scoped>
/*
 * The README arrives as HTML, so its headings can't use AppHeading. They take the same roles from the same tokens
 * instead: its ## arrives here as h3 (see docs.ts) and takes `subsection`, the demo titles' role; its ### arrives
 * as h4 and takes `small`. Each step down is clearly smaller than the one above it. See the type roles in
 * docs/design/design-system.md, and keep these in step with AppHeading.vue.
 */
.markdown :deep(h3) {
    scroll-margin-top: 6rem;
    margin-top: 3rem;

    font-family: var(--font-display);
    font-size: var(--text-2xl);
    line-height: var(--text-2xl--line-height);
    font-weight: var(--font-weight-extralight);
    letter-spacing: var(--tracking-tight);
}

@media (min-width: 40rem) {
    .markdown :deep(h3) {
        font-size: var(--text-3xl);
        line-height: var(--text-3xl--line-height);
    }
}

.markdown:first-child :deep(h3:first-child) {
    margin-top: 0;
}

.markdown :deep(h4) {
    scroll-margin-top: 6rem;
    margin-top: 2.25rem;

    font-family: var(--font-display);
    font-size: var(--text-xl);
    line-height: var(--text-xl--line-height);
    font-weight: var(--font-weight-extralight);
    letter-spacing: var(--tracking-tight);
}

.markdown :deep(p) {
    margin-top: 1rem;
    color: var(--ink-muted);
    line-height: 1.75;
}

.markdown :deep(ul) {
    margin-top: 1rem;
    padding-left: 1.1rem;
    list-style: disc;
}

.markdown :deep(li) {
    margin-top: 0.5rem;
    color: var(--ink-muted);
    line-height: 1.7;
}

.markdown :deep(li)::marker {
    color: var(--primary);
}

.markdown :deep(strong) {
    color: var(--ink);
    font-weight: var(--font-weight-semibold);
}

.markdown :deep(a) {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--primary);
    text-underline-offset: 4px;
}

.markdown :deep(code) {
    padding: 0.05rem 0.35rem;

    border-radius: 0.3rem;
    background-color: var(--raised);

    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 0.85em;
    overflow-wrap: anywhere;
}
</style>
