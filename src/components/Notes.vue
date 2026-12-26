<script setup lang="ts">
// What opens at /notes: every topic in the middle, the whole graph beside it (or large, with ?view=graph).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import notes from 'virtual:notes'
import NoteGraph from './NoteGraph.vue'
import NoteRows from './NoteRows.vue'
import { fullGraph } from '../data/noteGraph'
import { isIndex, topics } from '../data/noteTopics'

const route = useRoute()
const large = computed(() => String(route.query.view ?? '').toLowerCase() === 'graph')
// index notes only repeat these lists
const groups = topics(notes.filter((n) => !isIndex(n)))
// enough to see what a topic holds; every topic stays within a short scroll
const FIRST = 5
const graph = fullGraph(notes)
</script>

<template>
  <div class="columns" :class="{ large }">
    <section v-if="large" aria-labelledby="graph-title">
      <div class="graph-head">
        <h1 id="graph-title" class="page-title">Graph</h1>
        <router-link to="/notes" class="resize" aria-label="Close the large graph" title="Close"><i class="pi pi-times"></i></router-link>
      </div>
      <NoteGraph :graph="graph" label="How the notes link to each other" class="big" />
      <ul class="legend">
        <li><span class="dot"></span>Note</li>
        <li><span class="dot tag"></span>Tag</li>
        <li><span class="line"></span>Link</li>
      </ul>
    </section>

    <template v-else>
      <div>
        <h1 class="page-title">Notes</h1>
        <section v-for="g in groups" :key="g.folder" class="topic">
          <h2>{{ g.label }}</h2>
          <NoteRows :notes="g.notes.slice(0, FIRST)" />
          <details v-if="g.notes.length > FIRST" class="rest">
            <summary>{{ g.notes.length - FIRST }} more</summary>
            <NoteRows :notes="g.notes.slice(FIRST)" />
          </details>
        </section>
      </div>
      <aside class="panel" aria-label="Graph of the notes">
        <div class="graph-head">
          <h2>Graph</h2>
          <router-link to="/notes?view=graph" class="resize" aria-label="Open the large graph" title="Enlarge"><i class="pi pi-window-maximize"></i></router-link>
        </div>
        <NoteGraph :graph="graph" label="How the notes link to each other" class="local" />
      </aside>
    </template>
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 2.25rem;
  align-items: start;
}

.large {
  grid-template-columns: minmax(0, 1fr);
}

.topic {
  margin-top: 2.25rem;
}

.topic h2 {
  margin: 0 0 0.7rem;
  font-size: 1.3rem;
  font-weight: 600;
}

.panel {
  position: sticky;
  top: 84px;
}

.graph-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.4rem;
}

.resize {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  color: var(--ink-3);
}

.resize:hover {
  background: color-mix(in srgb, var(--ink) 6%, transparent);
  color: var(--ink);
}

.panel h2 {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
}

.local {
  height: 300px;
}

.big {
  height: min(620px, 70svh);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.75rem;
  margin: 0.9rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.88rem;
  color: var(--ink-2);
}

.legend li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ink) 60%, var(--bg));
}

.dot.tag {
  background: none;
  border: 1.5px solid var(--muted);
}

.line {
  width: 20px;
  border-top: 1.5px solid color-mix(in srgb, var(--ink) 45%, var(--bg));
}

.rest summary {
  padding: 0.7rem 0;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--accent-text);
  cursor: pointer;
}

@media (max-width: 1060px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
  .panel {
    position: static;
  }
  .local {
    height: 340px;
  }
}

@media (max-width: 799px) {
  .rest summary {
    min-height: 44px;
    align-content: center;
  }
  .resize {
    width: 44px;
    height: 44px;
  }
}
</style>
