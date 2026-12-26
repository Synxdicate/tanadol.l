<script setup lang="ts">
// The notes of one topic, each with a line on what it covers.
import { computed } from 'vue'
import type { NoteEntry } from '../data/renderNotes'
import { covers, isIndex, splitDay } from '../data/noteTopics'

const props = defineProps<{ notes: NoteEntry[] }>()
const rows = computed(() =>
  props.notes.filter((n) => !isIndex(n)).map((n) => ({ ...splitDay(n.title), slug: n.slug, covers: covers(n) })),
)
</script>

<template>
  <ul>
    <li v-for="r in rows" :key="r.slug">
      <router-link :to="`/notes/${r.slug}`" :class="{ lesson: r.day }">
        <span v-if="r.day" class="day">Day {{ r.day }}</span>
        <span class="name" lang="th">{{ r.name }}</span>
        <span v-if="r.covers" class="covers" lang="th">{{ r.covers }}</span>
      </router-link>
    </li>
  </ul>
</template>

<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  border-top: 1px solid var(--line);
}

li:last-child {
  border-bottom: 1px solid var(--line);
}

a {
  display: grid;
  gap: 0.1rem 1rem;
  padding: 0.7rem 0;
}

/* every lesson name starts on the same line, whatever its day number */
.lesson {
  grid-template-columns: 4.2rem minmax(0, 1fr);
}

.lesson .covers {
  grid-column: 2;
}

.day {
  font-size: 0.88rem;
  line-height: 1.6rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.name {
  font-weight: 600;
  line-height: 1.6rem;
}

.covers {
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--ink-3);
}

a:hover .name {
  color: var(--accent-text);
}
</style>
