<script setup lang="ts">
// Case study: how Kao is tested. Every claim here comes from the public repo
// (github.com/Synxdicate/exercise_plan): test names are quoted from the test files, and
// the pipeline from .github/workflows/ci.yml. Counts are given as "40+" so they stay true
// as tests are added.
import ProjectArt from './ProjectArt.vue'

const REPO = 'https://github.com/Synxdicate/exercise_plan'
const LIVE = 'https://exercise-plan-pi.vercel.app'

const facts = [
  { k: 'Built', v: 'Oct – Nov 2026, 170+ commits' },
  { k: 'Platforms', v: 'Web (Vercel) and Android (Capacitor)' },
  { k: 'Stack', v: 'React, TypeScript, Supabase' },
  { k: 'Tests', v: 'Vitest, Playwright, axe-core' },
]

const layers = [
  {
    name: 'Unit',
    tool: 'Vitest · 40+ files',
    text: 'The training logic lives in plain functions under src/lib (plans, pace zones, progression, safety rules, sync), so most of the app can be tested without a browser.',
  },
  {
    name: 'End-to-end',
    tool: 'Playwright · 5 suites',
    text: 'Runs the production build on a Pixel 7 sized screen with a Thai locale and Bangkok time zone, in signed-out mode so CI needs no account or real backend.',
  },
  {
    name: 'Accessibility',
    tool: 'axe-core in Playwright',
    text: 'Visits every tab in both light and dark themes and fails the run on any serious or critical axe violation.',
  },
]

const cases = [
  {
    title: 'Health screening before training',
    why: 'The app tells people whether to see a doctor before starting, following the ACSM 2015 pre-participation screening. That decision is too important to leave untested.',
    tests: [
      'มีอาการ → พบแพทย์เสมอ (symptoms → always see a doctor)',
      'มีโรคแต่ยังไม่ออกกำลังกาย → พบแพทย์ก่อน (disease, not yet exercising → doctor first)',
      'ปัญหาข้อไม่ได้ห้ามออกกำลังกาย (joint problems alone do not rule out exercise)',
    ],
  },
  {
    title: 'Pain guard',
    why: 'When a runner reports pain, the plan changes itself for a week. The tests pin down exactly what may change, and what must never change.',
    tests: [
      'lower-leg pain in the last 7 days guards the plan for 7 days from the report',
      'turns strides/hills/quality days into easy runs of the same distance and removes jumps, only inside the window',
      'never touches race day and its notes have English',
    ],
  },
  {
    title: 'Sync between devices',
    why: 'A run recorded on one phone went missing after another device with older data saved over it. The fix is a three-way merge, and the bug itself became a test so it cannot come back.',
    tests: [
      'a write made from stale local data merges with runs another device added (the lost 10 Nov run)',
      'a run deleted on another device is not brought back by a stale device (3-way merge)',
      'settings (single values) keep the local edit on conflict',
    ],
  },
]
</script>

<template>
  <div class="page case">
    <header class="page-header">
      <router-link to="/project" class="back font-mono"><i class="pi pi-arrow-left" aria-hidden="true"></i> All projects</router-link>
      <p class="eyebrow font-mono">Case study · QA</p>
      <h1 class="page-title">Kao</h1>
      <p class="lead">
        A running and strength coach I built, and how I test it: unit tests for the training rules,
        end-to-end and accessibility tests on the real build, all run in CI on every push.
      </p>
      <dl class="facts">
        <div v-for="f in facts" :key="f.k">
          <dt class="font-mono">{{ f.k }}</dt>
          <dd>{{ f.v }}</dd>
        </div>
      </dl>
      <div class="links">
        <a :href="REPO" target="_blank" rel="noopener noreferrer" class="btn btn-primary"><i class="pi pi-github" aria-hidden="true"></i> Source code</a>
        <a :href="LIVE" target="_blank" rel="noopener noreferrer" class="btn btn-ghost"><i class="pi pi-external-link" aria-hidden="true"></i> Open the app</a>
      </div>
    </header>

    <section class="block">
      <div class="section-head"><h2 class="section-label">/ The app</h2></div>
      <p class="prose">
        Kao (ก้าว, "step") plans running and strength training: GPS run tracking with voice cues, programs from a first
        5K to a marathon, plans that adjust for injuries, heat and air-quality checks, and a nutrition log with Thai
        food. A wrong plan here can hurt someone, so the rules behind it are where most of the testing goes.
      </p>
    </section>

    <section class="block">
      <div class="section-head"><h2 class="section-label">/ Test layers</h2></div>
      <ol v-reveal.stagger class="layers">
        <li v-for="(l, i) in layers" :key="l.name" class="card layer">
          <span class="layer-no font-mono">{{ String(i + 1).padStart(2, '0') }}</span>
          <h3>{{ l.name }}</h3>
          <span class="tool font-mono">{{ l.tool }}</span>
          <p>{{ l.text }}</p>
        </li>
      </ol>
    </section>

    <section class="block">
      <div class="section-head"><h2 class="section-label">/ Rules written as tests</h2><span class="section-note font-mono">quoted from the repo</span></div>
      <article v-for="c in cases" :key="c.title" class="case-item">
        <h3>{{ c.title }}</h3>
        <p class="prose">{{ c.why }}</p>
        <ul class="tests font-mono">
          <li v-for="t in c.tests" :key="t"><span class="pass" aria-hidden="true">✓</span> {{ t }}</li>
        </ul>
      </article>
    </section>

    <section class="block">
      <div class="section-head"><h2 class="section-label">/ CI pipeline</h2><span class="section-note font-mono">.github/workflows/ci.yml</span></div>
      <ProjectArt name="Kao (ก้าว)" />
      <p class="prose caption">
        GitHub Actions runs lint (oxlint), the unit tests, a production build and the Playwright suites on every push
        and pull request. When a run fails, the Playwright report and test results are kept as an artifact for a
        week, so the failure can be looked at instead of guessed at.
      </p>
    </section>
  </div>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.75rem;
  color: var(--muted);
  margin-bottom: 1.5rem;
}

.back:hover {
  color: var(--accent-text);
}

.eyebrow {
  margin: 0 0 1rem; /* the script title's tall capitals reach up into this gap */
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent-text);
}

.case .page-title {
  margin-top: 0.15em;
}

.lead {
  max-width: 62ch;
  margin: 0.25rem 0 1.75rem;
  font-size: 1.05rem;
  line-height: 1.7;
  color: var(--ink-2);
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 1px;
  margin: 0 0 1.75rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: var(--line);
}

.facts div {
  padding: 0.85rem 1rem;
  background: var(--card);
}

.facts dt {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.facts dd {
  margin: 0.25rem 0 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.block {
  margin-bottom: 4rem;
}

.prose {
  max-width: 68ch;
  line-height: 1.75;
  color: var(--ink-2);
  margin: 0;
}

.layers {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}

.layer {
  padding: 1.4rem;
}

.layer-no {
  font-size: 0.75rem;
  color: var(--accent-text);
}

.layer h3 {
  margin: 0.4rem 0 0.2rem;
  font-size: 1.1rem;
}

.tool {
  font-size: 0.75rem;
  color: var(--muted);
}

.layer p {
  margin: 0.8rem 0 0;
  font-size: 0.88rem;
  line-height: 1.65;
  color: var(--ink-2);
}

.case-item {
  padding: 1.5rem 0;
  border-top: 1px solid var(--line);
}

.case-item:first-of-type {
  border-top: none;
  padding-top: 0;
}

.case-item h3 {
  margin: 0 0 0.6rem;
  font-size: 1.1rem;
}

/* test output, styled like a passing test run */
.tests {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--ink) 3%, var(--card));
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--ink-2);
  overflow-wrap: anywhere;
}

.tests li + li {
  margin-top: 0.4rem;
}

.pass {
  color: var(--accent-text);
  font-weight: 700;
  margin-right: 0.35rem;
}

.caption {
  margin-top: 1rem;
}
</style>
