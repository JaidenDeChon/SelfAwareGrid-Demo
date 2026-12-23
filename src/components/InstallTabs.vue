<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';

const managers = [
    { id: 'npm', command: 'npm install self-aware-grid' },
    { id: 'pnpm', command: 'pnpm add self-aware-grid' },
    { id: 'yarn', command: 'yarn add self-aware-grid' },
    { id: 'bun', command: 'bun add self-aware-grid' },
    { id: 'deno', command: 'deno add npm:self-aware-grid' }
];

const active = ref(managers[0].id);
const command = computed(() => managers.find((m) => m.id === active.value)?.command ?? managers[0].command);

/*
 * The hero and the docs both render this component, so every id is minted per instance.
 */
const baseId = useId();
const tabId = (id: string) => `${baseId}-tab-${id}`;
const panelId = `${baseId}-panel`;

/**
 * The ARIA tabs keyboard pattern: one tab stop for the whole list, arrow keys move between tabs, Home and End
 * jump to the ends. Selection follows focus, which suits five tabs that each swap one line of text.
 */
function onTabKeydown (event: KeyboardEvent, index: number): void {
    const last = managers.length - 1;
    const next: Record<string, number> = {
        ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last
    };

    if (!(event.key in next)) return;
    event.preventDefault();

    const target = next[event.key];
    active.value = managers[target].id;
    // By id rather than a template ref array, whose order Vue does not promise to match the list's.
    void nextTick(() => document.getElementById(tabId(managers[target].id))?.focus());
}

const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy (): Promise<void> {
    try {
        await navigator.clipboard.writeText(command.value);
        copied.value = true;
        clearTimeout(timer);
        timer = setTimeout(() => { copied.value = false; }, 1600);
    } catch {
        // Clipboard access can be blocked; the command is selectable either way.
    }
}
</script>

<template>
    <!--
        Two stacked boxes that read as one outline, in the same weight and colour as every other snippet on
        the page. The header drops its bottom border so the command's top border is the single line between
        them — which means the whole of the command's outline, divider included, is what turns blue on hover,
        while the header's stays put.
    -->
    <div class="w-full min-w-0">

        <div
            class="flex flex-wrap items-center gap-1 rounded-t-xl border border-b-0 border-line bg-raised px-3 py-2"
            role="tablist"
            aria-label="Package manager"
        >
            <!--
                The selected tab carries a border as well as a tint, so the selection does not rest on colour
                alone (WCAG 2.2 SC 1.4.1) and its outline meets 3:1 against the header (SC 1.4.11).
            -->
            <button
                v-for="(manager, index) in managers"
                :id="tabId(manager.id)"
                :key="manager.id"
                type="button"
                role="tab"
                :aria-selected="active === manager.id"
                :aria-controls="panelId"
                :tabindex="active === manager.id ? 0 : -1"
                class="rounded-md border px-2 py-1 font-mono text-xs transition-colors duration-150"
                :class="active === manager.id
                    ? 'border-brand-500 bg-brand-500/15 text-brand-text'
                    : 'border-transparent text-ink-muted hover:text-ink'"
                @click="active = manager.id"
                @keydown="onTabKeydown($event, index)"
            >{{ manager.id }}</button>
        </div>

        <div :id="panelId" role="tabpanel" :aria-labelledby="tabId(active)">
            <!-- Square top corners, since the header sits directly on this border. -->
            <button
                type="button"
                class="install-command flex w-full items-center justify-between gap-4 rounded-b-xl border border-line bg-raised px-4 py-3 text-left font-mono text-sm text-ink transition-colors duration-150"
                :aria-label="`Copy: ${command}`"
                @click="copy"
            >
                <span class="truncate">{{ command }}</span>
                <span class="copy-hint shrink-0 text-xs text-ink-muted transition-colors duration-150" aria-hidden="true">
                    {{ copied ? 'copied' : 'copy' }}
                </span>
            </button>
        </div>

        <!-- The button's name does not change when the copy succeeds, so the result is read out here. -->
        <p class="sr-only" aria-live="polite">{{ copied ? 'Copied to clipboard' : '' }}</p>
    </div>
</template>

<style scoped>
.install-command {
    border-top-left-radius: 0;
    border-top-right-radius: 0;

    transition: border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
}

.install-command:hover,
.install-command:focus-visible {
    border-color: var(--color-brand-500);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-brand-500) 14%, transparent);
}

.install-command:hover .copy-hint,
.install-command:focus-visible .copy-hint {
    color: var(--color-brand-text);
}

@media (prefers-reduced-motion: reduce) {
    .install-command {
        transition: none;
    }
}
</style>
