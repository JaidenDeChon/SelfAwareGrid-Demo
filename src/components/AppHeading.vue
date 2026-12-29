<script setup lang="ts">
import { computed } from 'vue';

/*
 * The page's heading roles, defined once. A role is how a heading looks; `level` is where it sits in the
 * document outline, so the two can be chosen independently. Spacing above a heading belongs to the call site.
 * The README headings rendered in the docs section are styled from the same values in DocsSection.vue.
 */
type Role = 'title' | 'section' | 'subsection' | 'small' | 'minor';

const roles: Record<Role, string> = {
    /** The hero title. Idiqlat's heaviest weight (400); it has nothing heavier. */
    title: 'font-display text-4xl font-normal leading-display tracking-tight sm:text-6xl lg:text-7xl',
    /** "Examples", "Documentation". */
    section: 'font-display text-3xl font-extralight tracking-tight sm:text-4xl',
    /** Each demo's title, "Installation", and the README's top-level headings (styled in DocsSection.vue). */
    subsection: 'font-display text-2xl font-extralight tracking-tight sm:text-3xl',
    /** The README's second-level headings (styled in DocsSection.vue). */
    small: 'font-display text-xl font-extralight tracking-tight',
    /** The short line above a demo's controls: "Rules:", "Resize me!". */
    minor: 'font-display text-lg font-extralight tracking-tight'
};

const props = defineProps<{
    level: 1 | 2 | 3 | 4;
    variant: Role;
}>();

const tag = computed(() => `h${props.level}`);
</script>

<template>
    <component :is="tag" :class="roles[variant]"><slot /></component>
</template>
