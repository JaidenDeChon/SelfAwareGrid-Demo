<script setup lang="ts">
import AppHeading from './AppHeading.vue';
import NavigationDemo from './NavigationDemo.vue';
import LifeDemo from './LifeDemo.vue';
import StylingDemo from './StylingDemo.vue';
</script>

<template>
    <section id="examples" class="scroll-mt-20 pt-10 sm:pt-16">

        <AppHeading :level="2" variant="section">Examples</AppHeading>

        <NavigationDemo />
        <hr class="border-line" />
        <LifeDemo />
        <hr class="border-line" />
        <StylingDemo />
    </section>
</template>
