<script setup lang="ts">
/** How many cells the Navigation and Styling demos hold. */
const count = defineModel<number>({ required: true });

const MIN = 4;
const MAX = 72;
</script>

<template>
    <!--
        Above the grid, not below it. Each added row pushes everything under the grid down by a row, so a
        second tap at the same spot used to land on the width slider instead and snap the panel to its minimum.
    -->
    <div class="mt-4 flex flex-wrap items-center gap-3">
        <button
            type="button"
            class="btn btn-outline btn-md"
            :disabled="count >= MAX"
            @click="count = Math.min(MAX, count + 1)"
        >Add one</button>
        <button
            type="button"
            class="btn btn-outline btn-md"
            :disabled="count <= MIN"
            @click="count = Math.max(MIN, count - 1)"
        >Remove one</button>

        <slot />
    </div>
</template>
