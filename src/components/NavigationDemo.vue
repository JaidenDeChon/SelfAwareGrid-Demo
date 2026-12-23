<script setup lang="ts">
import { nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import ResizablePanel from './ResizablePanel.vue';
import CodeBlock from './CodeBlock.vue';
import StatChip from './StatChip.vue';
import AppHeading from './AppHeading.vue';
import DemoIntro from './DemoIntro.vue';
import LeadText from './LeadText.vue';
import CellCountControls from './CellCountControls.vue';
import { useSelfAwareGrid } from '../composables/useSelfAwareGrid';
import { initialCellCount } from '../cellCount';

type Direction = 'up' | 'down' | 'left' | 'right';

const gridElement = useTemplateRef<HTMLElement>('gridElement');
const { grid, columnCount, rowCount, refresh } = useSelfAwareGrid(gridElement);

const cellCount = ref(initialCellCount(24));
const activeIndex = ref(0);

const hintId = useId();

/**
 * The arrow pad moves the selection without moving focus, so a screen reader user pressing it would hear
 * nothing change. This is read out through a polite live region instead (WCAG 2.2 SC 4.1.3).
 */
const announcement = ref('');

watch(cellCount, () => {
    if (activeIndex.value >= cellCount.value) activeIndex.value = cellCount.value - 1;
    refresh();
}, { flush: 'post' });

function resolve (direction: Direction, from: number): number | undefined {
    const instance = grid.value;
    if (!instance) return undefined;

    switch (direction) {
        case 'up': return instance.getGridItemAbove(from);
        case 'down': return instance.getGridItemBelow(from);
        case 'left': return instance.getGridItemToTheLeft(from);
        case 'right': return instance.getGridItemToTheRight(from);
    }
}

/**
 * Moves the selection. `focusCell` is false for the on-screen arrow pad so that repeated taps do not have to
 * chase focus back to the pad on a touch screen.
 */
function move (direction: Direction, focusCell: boolean): void {
    const next = resolve(direction, activeIndex.value);
    if (next === undefined) return;

    // The library returns raw arithmetic for partially-filled rows, so keep it inside the grid.
    activeIndex.value = Math.min(Math.max(next, 0), cellCount.value - 1);

    void nextTick(() => {
        const cell = gridElement.value?.children[activeIndex.value] as HTMLElement | undefined;
        if (!cell) return;
        if (focusCell) {
            cell.focus();
            return;
        }

        announcement.value = `Cell ${activeIndex.value} selected`;
        // Smooth scrolling is motion too; a reader who has asked for less of it gets an instant jump.
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        cell.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
}

/** The original demo's shortcut into the grid: put focus on cell zero and let the arrow keys take over. */
function focusFirstChild (): void {
    activeIndex.value = 0;
    void nextTick(() => (gridElement.value?.children[0] as HTMLElement | undefined)?.focus());
}

function onKeydown (event: KeyboardEvent): void {
    const directions: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right'
    };

    const direction = directions[event.key];
    if (!direction) return;

    event.preventDefault();
    move(direction, true);
}

const snippet = `const grid = new SelfAwareGrid(gridElement);

gridElement.addEventListener('keydown', (event) => {
    const from = activeIndex;

    if (event.key === 'ArrowUp')    next = grid.getGridItemAbove(from);
    if (event.key === 'ArrowDown')  next = grid.getGridItemBelow(from);
    if (event.key === 'ArrowLeft')  next = grid.getGridItemToTheLeft(from);
    if (event.key === 'ArrowRight') next = grid.getGridItemToTheRight(from);

    gridElement.children[next].focus();
});`;

/*
 * One arrow icon, turned to face each direction. It is drawn in the page's icon style (24px box, 1.8 stroke, round
 * caps) rather than as a text glyph, whose shape and size change with the font and platform.
 */
const pad: { direction: Direction; label: string; turn: number; area: string }[] = [
    { direction: 'up', label: 'Move up', turn: 0, area: 'up' },
    { direction: 'left', label: 'Move left', turn: 270, area: 'left' },
    { direction: 'right', label: 'Move right', turn: 90, area: 'right' },
    { direction: 'down', label: 'Move down', turn: 180, area: 'down' }
];
</script>

<template>
    <section id="navigation" class="scroll-mt-20 py-14 sm:py-20">

        <DemoIntro number="01" eyebrow="Navigation" title="Navigate a grid like a spreadsheet">
            <!-- The package author's own description of the problem, kept word for word. -->
            <LeadText>
                There is no easy way to navigate a grid of focusable items the same way you would a spreadsheet. If you
                want to traverse through a grid using anything other than your &ldquo;Tab&rdquo; key, such as arrow-keys
                or anything else, or if you want to traverse vertically and not just horizontally, you&rsquo;re in for a
                hard time setting that behavior up on your own. SelfAwareGrid helps with this process, providing an easy
                way to make this behavior possible on a responsive grid.
            </LeadText>
        </DemoIntro>

        <div class="mt-8 flex flex-wrap gap-2 sm:gap-3">
            <StatChip label="Column count" :value="columnCount" />
            <StatChip label="Row count" :value="rowCount" />
            <StatChip label="Focused child" :value="activeIndex" />
        </div>

        <CellCountControls v-model="cellCount" />

        <AppHeading :id="hintId" :level="4" variant="minor" class="mt-8">
            Focus a grid item, then traverse using arrow-keys!
        </AppHeading>

        <div class="mt-3">
            <ResizablePanel label="Resize the navigation demo grid" :initial-fraction="0.72">
                <!--
                    A named group, described by the heading above, so a screen reader announces what the cells
                    are and how to move between them when focus first lands on one. Only the selected cell is
                    in the tab order (a roving tabindex); the arrow keys move within the group.
                -->
                <div
                    ref="gridElement"
                    class="demo-grid"
                    role="group"
                    aria-label="Navigation demo grid"
                    :aria-describedby="hintId"
                    @keydown="onKeydown"
                >
                    <button
                        v-for="index in cellCount"
                        :key="index"
                        type="button"
                        class="demo-cell"
                        :data-active="activeIndex === index - 1 || undefined"
                        :tabindex="activeIndex === index - 1 ? 0 : -1"
                        :aria-label="`Cell ${index - 1}`"
                        @click="activeIndex = index - 1"
                    >{{ index - 1 }}</button>
                </div>
            </ResizablePanel>
        </div>

        <div class="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex flex-col items-start gap-3">
                <button type="button" class="btn btn-outline btn-md" @click="focusFirstChild">Focus First Child</button>
                <p class="max-w-md text-sm leading-relaxed text-ink-muted">
                    Once you focus a cell, use the arrow keys on your keyboard (or the keypad here) to traverse
                    the grid in any direction.
                </p>
            </div>

            <p class="sr-only" aria-live="polite">{{ announcement }}</p>

            <div class="arrow-pad" role="group" aria-label="Move the selection">
                <button
                    v-for="button in pad"
                    :key="button.direction"
                    type="button"
                    class="btn btn-outline btn-icon pad-button"
                    :style="{ gridArea: button.area }"
                    :aria-label="button.label"
                    @click="move(button.direction, false)"
                >
                    <svg
                        class="h-4 w-4"
                        :style="{ transform: `rotate(${button.turn}deg)` }"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                        focusable="false"
                    >
                        <path d="M12 19V5M5 12l7-7 7 7" />
                    </svg>
                </button>
            </div>
        </div>

        <div class="mt-6">
            <CodeBlock label="navigation.js" :code="snippet" />
        </div>
    </section>
</template>

<style scoped>
/* The grid and cell themselves are .demo-grid and .demo-cell in style.css, shared with the Styling demo. */

/* A data attribute rather than a bound class, so Vue never overwrites the classnames SelfAwareGrid assigns. */
.demo-cell[data-active] {
    border-color: transparent;
    background: var(--primary);
    color: var(--ink-on-brand);
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
}

.arrow-pad {
    display: grid;
    grid-template-areas:
        '.    up    .'
        'left down  right';
    gap: calc(var(--spacing) * 2);
    justify-content: start;
}

/* The pad's buttons are outline icon buttons (style.css), a little larger so they are easy to tap. */
.pad-button {
    --btn-icon: 3rem;
}
</style>
