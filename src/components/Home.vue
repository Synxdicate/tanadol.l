<script setup lang="ts">
import { ref } from 'vue'
import { articles } from '../data/articleIndex'
import noteTopics from 'virtual:note-topics'
import { awards, profile, projects } from '../data/profile'
import GithubActivity from './GithubActivity.vue'

const featured = projects.filter((p) => p.featured)
const topAwards = awards.filter((a) => /Place|Winner|Runner-up/.test(a.result)).slice(0, 3)
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const copied = ref(false)
let copyTimer = 0
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(profile.email)
  } catch {
    window.location.href = `mailto:${profile.email}`
    return
  }
  copied.value = true
  clearTimeout(copyTimer)
  copyTimer = window.setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <div class="page">
    <section class="hero">
      <h1>{{ profile.name }}</h1>
      <p class="role">Cybersecurity student, Khon Kaen University</p>
      <p class="intro">
        I test systems, from web and API to network pentesting, and I build them too. I'm in my third year and
        looking for an internship in {{ profile.lookingFor.join(', ').replace(/, ([^,]*)$/, ' or $1') }}.
      </p>
      <div class="actions">
        <router-link to="/resume" class="btn btn-primary">View resume</router-link>
        <a :href="`mailto:${profile.email}`" class="btn btn-ghost">Contact me</a>
      </div>
    </section>

    <section class="block">
      <div class="section-head">
        <h2 class="section-label">Featured projects</h2>
        <router-link to="/project" class="more-link">All {{ projects.length }} projects</router-link>
      </div>
      <div class="featured">
        <!-- a project with a case study on this site opens it; the others open the app or code -->
        <component
          :is="p.caseStudy ? 'router-link' : 'a'"
          v-for="p in featured"
          :key="p.name"
          v-bind="p.caseStudy ? { to: p.caseStudy } : { href: p.demo || p.github, target: '_blank', rel: 'noopener noreferrer' }"
          class="card project"
        >
          <span class="kind">{{ p.kind }}</span>
          <h3>{{ p.name }}</h3>
          <p>{{ p.desc }}</p>
          <span class="stack">{{ p.stack.join(', ') }}</span>
          <span class="go">{{ p.caseStudy ? 'Read the case study' : p.demo ? 'Open live' : 'View code' }}</span>
        </component>
      </div>
    </section>

    <section class="block">
      <div class="section-head">
        <h2 class="section-label">Awards</h2>
        <router-link to="/about" class="more-link">All {{ awards.length }} results</router-link>
      </div>
      <ul class="rows">
        <li v-for="a in topAwards" :key="a.title">
          <span class="when">{{ a.year }}</span>
          <span class="what">
            {{ a.title }}
            <a v-if="a.press" :href="a.press.url" target="_blank" rel="noopener noreferrer" class="press">News: {{ a.press.source }}</a>
          </span>
          <span class="result">{{ a.result }}</span>
        </li>
      </ul>
    </section>

    <GithubActivity />

    <section class="block">
      <div class="section-head">
        <h2 class="section-label">Writing</h2>
        <router-link to="/article" class="more-link">All articles</router-link>
      </div>
      <ul class="rows writing">
        <li v-for="a in articles.slice(0, 3)" :key="a.slug">
          <time class="when" :datetime="a.date">{{ formatDate(a.date) }}</time>
          <router-link :to="`/article/${a.slug}`" class="what">
            <span lang="th">{{ a.title }}</span>
            <span class="en">{{ a.enTitle }}</span>
          </router-link>
        </li>
      </ul>
    </section>

    <section class="block">
      <div class="section-head">
        <h2 class="section-label">Notes</h2>
        <router-link to="/notes" class="more-link">All notes</router-link>
      </div>
      <ul class="rows notes">
        <li v-for="t in noteTopics" :key="t.label">
          <span class="when">{{ t.label }}</span>
          <span class="titles">
            <router-link v-for="n in t.notes" :key="n.slug" :to="`/notes/${n.slug}`" lang="th">{{ n.title }}</router-link>
          </span>
          <span class="result">{{ t.count }} notes</span>
        </li>
      </ul>
    </section>

    <section class="contact">
      <h2 class="section-label">Contact</h2>
      <div class="actions">
        <a :href="`mailto:${profile.email}`" class="btn btn-primary">Email me</a>
        <button class="btn btn-ghost copy" aria-live="polite" @click="copyEmail">
          {{ copied ? 'Copied' : profile.email }}
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding: 2.5rem 0 4.5rem;
}

.hero h1 {
  margin: 0;
  font-size: clamp(2.2rem, 6vw, 3.25rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.1;
}

.role {
  margin: 0.6rem 0 0;
  font-size: 1.1rem;
  color: var(--muted);
}

.intro {
  max-width: 60ch;
  margin: 1.5rem 0 0;
  font-size: 1.05rem;
  line-height: 1.7;
  color: var(--ink-2);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.75rem;
}

.block {
  margin-bottom: 4rem;
}

/* exactly three featured projects: one row of three, or a single column, never 2 + 1 */
.featured {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.project {
  display: flex;
  flex-direction: column;
  padding: 1.4rem;
}

.kind,
.stack {
  font-size: 0.8rem;
  color: var(--muted);
}

.project h3 {
  /* one height for Latin and Thai names, so the cards line up */
  line-height: 1.75rem;
  margin: 0.25rem 0 0.6rem;
  font-size: 1.15rem;
}

.project p {
  flex: 1;
  margin: 0 0 1rem;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--ink-2);
}

.go {
  margin-top: 0.9rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--accent-text);
}

.project:hover .go,
.writing a:hover,
.titles a:hover,
.press:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.rows {
  list-style: none;
  margin: -1.25rem 0 0;
  padding: 0;
}

.rows li {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr) auto;
  gap: 0.25rem 1rem;
  align-items: baseline;
  padding: 0.9rem 0;
  border-bottom: 1px solid var(--line);
}

.when {
  font-size: 0.85rem;
  color: var(--muted);
}

.what {
  font-weight: 500;
  line-height: 1.6;
}

.press {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.2rem 0;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--accent-text);
}

.result {
  font-size: 0.9rem;
  color: var(--ink-2);
}

.en {
  display: block;
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--muted);
}

.titles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1.5rem;
}

.titles a {
  font-weight: 500;
}

.contact p {
  margin: 0;
  color: var(--ink-2);
}

.contact .section-label {
  margin-bottom: 0.5rem;
}

.contact .actions {
  margin-top: 1.25rem;
}

@media (max-width: 720px) {
  .featured {
    grid-template-columns: 1fr;
  }

  .hero {
    padding: 1.25rem 0 3.5rem;
  }
}

@media (pointer: coarse) {
  .titles a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
}

@media (max-width: 560px) {
  .rows li {
    grid-template-columns: 1fr;
  }
}
</style>
