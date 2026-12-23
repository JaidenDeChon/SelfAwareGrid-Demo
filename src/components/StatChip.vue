<script setup lang="ts">
defineProps<{ label: string; value: number | string }>();
</script>

<template>
    <div class="flex items-baseline gap-2 rounded-panel border border-line bg-panel px-3.5 py-2">
        <span class="font-mono text-xs text-ink-muted">{{ label }}:</span>
        <span class="font-mono text-xl font-semibold tabular-nums text-brand-text sm:text-2xl">{{ value }}</span>
    </div>
</template>
