<script setup lang="ts">
import SiteHeader from './components/SiteHeader.vue';
import HeroSection from './components/HeroSection.vue';
import PageContents from './components/PageContents.vue';
import ExamplesSection from './components/ExamplesSection.vue';
import DocsSection from './components/DocsSection.vue';
import SiteFooter from './components/SiteFooter.vue';
</script>

<template>
    <!--
        First thing in the tab order, so a keyboard user can jump past the header and land on the content.
        Hidden until it is focused. See docs/development/accessibility.md, "Page structure".
    -->
    <a href="#main" class="skip-link">Skip to main content</a>

    <SiteHeader />
    <!-- tabindex="-1" lets the skip link move focus here, not only scroll; it never joins the tab order. -->
    <main id="main" tabindex="-1">
        <HeroSection />

        <!--
            Everything below the hero shares one contents rail, which is why the sections inside this grid no
            longer carry the page gutter themselves: the wrapper holds it, and they are a column within it.
        -->
        <div class="shell lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
            <PageContents />

            <div class="min-w-0">
                <ExamplesSection />
                <DocsSection />
            </div>
        </div>
    </main>
    <SiteFooter />
</template>
