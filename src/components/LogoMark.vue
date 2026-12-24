<script setup lang="ts">
/*
 * Every place the mark appears today sits beside the word "SelfAwareGrid" or inside a link that is already
 * named, so it is decorative by default and hidden from assistive technology. Pass `label` only where the
 * mark stands alone and has to carry the name itself.
 */
defineProps<{ label?: string }>();
</script>

<template>
    <svg
        viewBox="0 0 512 512"
        :role="label ? 'img' : undefined"
        :aria-label="label"
        :aria-hidden="label ? undefined : 'true'"
        focusable="false"
        xmlns="http://www.w3.org/2000/svg"
    >
        <rect width="512" height="512" rx="102.4" ry="102.4" fill="#007BFF" />
        <g fill="#FFFFFF">
            <rect x="80" y="80" width="96" height="96" rx="20" />
            <rect x="208" y="80" width="96" height="96" rx="20" />
            <rect x="336" y="80" width="96" height="96" rx="20" />
            <rect x="80" y="208" width="96" height="96" rx="20" />
            <rect x="80" y="336" width="96" height="96" rx="20" />
            <rect x="208" y="208" width="96" height="96" rx="20" opacity="0.4" />
            <rect x="336" y="208" width="96" height="96" rx="20" opacity="0.4" />
            <rect x="208" y="336" width="96" height="96" rx="20" opacity="0.4" />
            <rect x="336" y="336" width="96" height="96" rx="20" opacity="0.4" />
        </g>
    </svg>
</template>
