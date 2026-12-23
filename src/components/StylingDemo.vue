<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import ResizablePanel from './ResizablePanel.vue';
import CodeBlock from './CodeBlock.vue';
import StatChip from './StatChip.vue';
import AppHeading from './AppHeading.vue';
import DemoIntro from './DemoIntro.vue';
import LeadText from './LeadText.vue';
import CellCountControls from './CellCountControls.vue';
import { useSelfAwareGrid } from '../composables/useSelfAwareGrid';
import { initialCellCount } from '../cellCount';

const gridElement = useTemplateRef<HTMLElement>('gridElement');
const { grid, columnCount, rowCount, refresh } = useSelfAwareGrid(gridElement);

const cellCount = ref(initialCellCount(32));
const selectedIndex = ref<number | null>(null);

// Adding or removing children changes the grid, so the library needs to re-collect them. `flush: 'post'` waits
// for Vue to have patched the DOM first.
watch(cellCount, () => {
    if (selectedIndex.value !== null && selectedIndex.value >= cellCount.value) selectedIndex.value = null;
    refresh();
}, { flush: 'post' });

const selection = computed(() => {
    // Touching these keeps the readout live as the panel is resized or cells are added.
    void columnCount.value;
    void rowCount.value;
    void cellCount.value;

    const instance = grid.value;
    const index = selectedIndex.value;
    if (!instance || index === null) return null;

    return {
        index,
        row: instance.isNthRow(index),
        column: instance.isNthColumn(index),
        isTopRow: instance.isTopRow(index),
        isBottomRow: instance.isBottomRow(index),
        isLeftColumn: instance.isLeftColumn(index),
        isRightColumn: instance.isRightColumn(index)
    };
});

const booleans = computed(() => {
    const current = selection.value;
    if (!current) return [];
    return [
        { name: 'isTopRow', value: current.isTopRow },
        { name: 'isBottomRow', value: current.isBottomRow },
        { name: 'isLeftColumn', value: current.isLeftColumn },
        { name: 'isRightColumn', value: current.isRightColumn }
    ];
});

/*
 * Pressing a cell updates the inspector below the grid, out of the reader's way. A screen reader user hears the
 * button become pressed but not what the inspector now says, so the key facts are read out once per press
 * through a polite live region (WCAG 2.2 SC 4.1.3). Only on a press: a resize changes the readout continuously,
 * and announcing every step of a drag would drown everything else out.
 */
const announcement = ref('');

function inspect (index: number): void {
    selectedIndex.value = selectedIndex.value === index ? null : index;

    void nextTick(() => {
        const current = selection.value;
        if (!current) {
            announcement.value = 'No cell selected';
            return;
        }

        const edges = booleans.value.filter((item) => item.value).map((item) => item.name);
        announcement.value = `Cell ${current.index}: row ${current.row}, column ${current.column}` +
            (edges.length ? `, ${edges.join(', ')}` : '');
    });
}

const snippet = `import SelfAwareGrid from 'self-aware-grid';

const grid = new SelfAwareGrid(document.querySelector('#gallery'));
grid.beginObservingResize();`;

const cssSnippet = `/* Every child is tagged with where it currently sits. */
.self-aware-grid__child--is-top-row    { background: #007BFF; }
.self-aware-grid__child--is-left-column { background: #007BFF; }
.self-aware-grid__child--is-bottom-row { background: #FFD700; }
.self-aware-grid__child--is-right-column { background: #FFD700; }`;
</script>

<template>
    <section id="styling" class="scroll-mt-20 py-14 sm:py-20">

        <DemoIntro number="03" eyebrow="Classnames" title="Style rows and columns easily">
            <!-- The package author's own description of the problem, kept word for word. -->
            <LeadText>
                Using CSS, there&rsquo;s no way to style specific columns or rows of a responsive grid. If you know
                exactly which column or row you&rsquo;d like to target, then you can do so, but if your grid is a
                responsive one, you&rsquo;re out of luck. SelfAwareGrid helps by allowing you to target and style any
                specific row or column in a grid with dynamically-placed children.
            </LeadText>
        </DemoIntro>

        <div class="mt-8 flex flex-wrap gap-2 sm:gap-3">
            <StatChip label="Column count" :value="columnCount" />
            <StatChip label="Row count" :value="rowCount" />
            <StatChip label="Cell count" :value="cellCount" />
        </div>

        <CellCountControls v-model="cellCount">
            <p class="basis-full font-mono text-xs text-ink-muted sm:basis-auto">Tap a cell to inspect it</p>
        </CellCountControls>

        <AppHeading :level="4" variant="minor" class="mt-8">Resize me!</AppHeading>

        <div class="mt-3">
            <ResizablePanel label="Resize the styling demo grid" :initial-fraction="0.72">
                <div ref="gridElement" class="demo-grid">
                    <button
                        v-for="index in cellCount"
                        :key="index"
                        type="button"
                        class="demo-cell"
                        :aria-pressed="selectedIndex === index - 1"
                        :aria-label="`Inspect cell ${index - 1}`"
                        @click="inspect(index - 1)"
                    >{{ index - 1 }}</button>
                </div>
            </ResizablePanel>
        </div>

        <p class="sr-only" aria-live="polite">{{ announcement }}</p>

        <!-- Inspector -->
        <div class="mt-5 rounded-2xl border border-line bg-panel p-4 sm:p-5">
            <p v-if="!selection" class="font-mono text-sm text-ink-muted">
                No cell selected. Tap one above to read its position straight off the API.
            </p>

            <div v-else class="flex flex-col gap-4">
                <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span class="font-mono text-sm text-ink-muted">cell</span>
                    <span class="font-mono text-2xl font-semibold text-brand-text">{{ selection.index }}</span>
                    <span class="font-mono text-sm text-ink-muted">
                        isNthRow &rarr; <span class="text-ink">{{ selection.row }}</span>
                        &nbsp;&middot;&nbsp;
                        isNthColumn &rarr; <span class="text-ink">{{ selection.column }}</span>
                    </span>
                </div>

                <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div
                        v-for="item in booleans"
                        :key="item.name"
                        class="rounded-lg border px-3 py-2 font-mono text-xs transition-colors duration-fade"
                        :class="item.value
                            ? 'border-primary/60 bg-primary/10 text-ink'
                            : 'border-line bg-raised text-ink-muted'"
                    >
                        <span class="block truncate">{{ item.name }}</span>
                        <span class="font-semibold" :class="item.value ? 'text-brand-text' : ''">{{ item.value }}</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="mt-6 grid min-w-0 gap-4 lg:grid-cols-2">
            <CodeBlock label="setup.js" :code="snippet" />
            <CodeBlock label="styles.css" :code="cssSnippet" lang="css" />
        </div>
    </section>
</template>

<style scoped>
/* The grid and cell themselves are .demo-grid and .demo-cell in style.css, shared with the Navigation demo. */
.demo-cell {
    transition:
        transform var(--duration-move) var(--ease-standard),
        box-shadow var(--duration-fade) var(--ease-standard);
}

.demo-cell:hover {
    transform: translateY(-1px);
}

/*
 * Keyed off `aria-pressed` rather than a bound class. SelfAwareGrid writes its classnames straight onto these
 * elements, and a `:class` binding makes Vue reassign the whole `className` whenever it changes — which wiped
 * the library's classnames each time a cell was selected or deselected.
 */
.demo-cell[aria-pressed='true'] {
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
}

/*
 * Everything below is driven purely by the classnames SelfAwareGrid assigns. Nothing here knows how many
 * columns the grid has — the same rules hold at every width.
 */
.demo-cell.self-aware-grid__child--is-top-row,
.demo-cell.self-aware-grid__child--is-left-column {
    border-color: transparent;
    background: var(--primary);
    color: var(--ink-on-brand);
}

.demo-cell.self-aware-grid__child--is-bottom-row,
.demo-cell.self-aware-grid__child--is-right-column {
    border-color: transparent;
    background: var(--accent);
    color: var(--ink-on-fill);
}

.demo-cell.self-aware-grid__child--is-top-row.self-aware-grid__child--is-left-column {
    background: var(--primary);
    color: var(--ink-on-brand);
}

/*
 * The two corners where the blue row meets the yellow column. Both take the same 135deg axis so that each
 * half of the cell faces the band it belongs to: top-right hands blue to the blue top row on its left and
 * yellow to the yellow right column below it, and bottom-left hands blue up to the blue left column and
 * yellow across to the yellow bottom row.
 */
.demo-cell.self-aware-grid__child--is-top-row.self-aware-grid__child--is-right-column,
.demo-cell.self-aware-grid__child--is-bottom-row.self-aware-grid__child--is-left-column {
    background: linear-gradient(135deg, var(--primary), var(--accent));
    color: var(--ink-on-brand);
}

.demo-cell.self-aware-grid__child--is-bottom-row.self-aware-grid__child--is-right-column {
    background: var(--accent);
    color: var(--ink-on-fill);
}

@media (prefers-reduced-motion: reduce) {
    .demo-cell {
        transition: none;
    }

    .demo-cell:hover {
        transform: none;
    }
}
</style>
