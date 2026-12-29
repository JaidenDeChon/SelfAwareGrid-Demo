<script setup lang="ts">
import AppHeading from './AppHeading.vue';

defineProps<{
    /** Two-digit position in the Examples section, e.g. "01". */
    number: string;
    /** The mono eyebrow above the title. */
    eyebrow: string;
    title: string;
}>();
</script>

<template>
    <p class="font-mono text-xs uppercase tracking-eyebrow text-brand-text">{{ number }} &mdash; {{ eyebrow }}</p>
    <AppHeading :level="3" variant="subsection" class="mt-3">{{ title }}</AppHeading>
    <!-- The lead paragraphs, as LeadText. -->
    <slot />
</template>
