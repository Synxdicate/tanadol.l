<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()
const openPalette = () => window.dispatchEvent(new CustomEvent('site:open-palette'))
</script>

<template>
  <div class="page">
    <h1 class="page-title">Page not found</h1>
    <p class="lead">There is nothing at <code>{{ route.path }}</code>. The link may be old or mistyped.</p>
    <div class="actions">
      <router-link to="/" class="btn btn-primary">Go to the home page</router-link>
      <button class="btn btn-ghost" @click="openPalette">Search the site</button>
    </div>
  </div>
</template>

<style scoped>
.lead {
  margin: 0.9rem 0 1.75rem;
  line-height: 1.7;
  color: var(--ink-2);
}

code {
  font-family: var(--font-mono);
  font-size: 0.9em;
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
