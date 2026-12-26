<script setup lang="ts" generic="T extends string">
defineProps<{ options: readonly T[]; label: string; count?: (o: T) => number; text?: (o: T) => string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="filters" role="group" :aria-label="label">
    <button v-for="o in options" :key="o" :aria-pressed="model === o" @click="model = o">
      {{ text ? text(o) : o }}<span v-if="count" class="count">{{ count(o) }}</span>
    </button>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2.25rem;
}

button {
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
  border-radius: 6px;
  background: none;
  color: var(--ink-2);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 500;
}

button:hover {
  border-color: color-mix(in srgb, var(--ink) 45%, transparent);
}

button[aria-pressed='true'] {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}

.count {
  margin-left: 0.4rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}
</style>
