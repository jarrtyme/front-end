<script setup>
import { computed, ref } from 'vue'
import { definition, richLines, richParts } from '@/config/inlineBlocks'

const props = defineProps({ block: Object, sections: Array })
const dialog = ref()
const selected = ref(null)
const formatted = computed(() => richLines(props.block.richHtml))
const rows = computed(() =>
  props.block.inline.text
    .split('\n')
    .map((line, index) => {
      const [title, summary, detail] = line.split(/[|｜]/).map(value => value.trim())
      const rich = formatted.value[index]
      const [titleHtml, summaryHtml, detailHtml] = rich ? richParts(rich, 3) : []
      return { title, summary, detail, titleHtml, summaryHtml, detailHtml }
    })
    .filter(row => row.title)
)

const targets = computed(() =>
  rows.value
    .map(row => {
      const section = props.sections.find(
        item => definition(item.inline?.kind)?.label === row.title
      )
      return { ...row, kind: section?.inline.kind }
    })
    .filter(row => row.kind && row.kind !== 'jump')
)

function jump(event, kind) {
  const parent = event.currentTarget.closest('[data-section]').parentElement
  parent
    .querySelector('[data-section="' + kind + '"]')
    ?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    })
}

function show(row) {
  selected.value = row
  dialog.value.showModal()
}
</script>

<template>
  <nav v-if="block.displayType === 'jump'" aria-label="页面导航">
    <button v-for="item in targets" :key="item.kind" @click="jump($event, item.kind)">
      <span v-if="item.titleHtml" v-html="item.titleHtml"></span>
      <template v-else>{{ item.title }}</template>
    </button>
  </nav>
  <section v-else-if="block.displayType === 'benefits'" class="services">
    <button v-for="(row, i) in rows" :key="i" @click="show(row)">
      <strong v-if="row.titleHtml" v-html="row.titleHtml"></strong>
      <strong v-else>{{ row.title }}</strong>
      <span v-if="row.summaryHtml" v-html="row.summaryHtml"></span>
      <span v-else>{{ row.summary }}</span>
      <b aria-hidden="true">+</b>
    </button>
    <dialog ref="dialog" @click.self="dialog.close()">
      <div>
        <button aria-label="关闭" @click="dialog.close()">×</button>
        <h2 v-if="selected?.titleHtml" v-html="selected?.titleHtml"></h2>
        <h2 v-else>{{ selected?.title }}</h2>
        <p v-if="selected?.detailHtml || selected?.summaryHtml" v-html="selected?.detailHtml || selected?.summaryHtml"></p>
        <p v-else>{{ selected?.detail || selected?.summary }}</p>
      </div>
    </dialog>
  </section>
  <section v-else class="explore">
    <details v-for="(row, i) in rows" :key="i">
      <summary v-if="row.titleHtml" v-html="row.titleHtml"></summary>
      <summary v-else>{{ row.title }}</summary>
      <p v-if="row.summaryHtml" v-html="row.summaryHtml"></p>
      <p v-else>{{ row.summary }}</p>
    </details>
  </section>
</template>

<style scoped>
nav,
.services {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding: 20px 5%;
  scroll-snap-type: x proximity;
}
button {
  border: 0;
  cursor: pointer;
  color: #202124;
  font: inherit;
  background: #f2f3f5;
}
nav button {
  white-space: nowrap;
  border-radius: 32px;
  padding: 14px 22px;
}
.services {
  background: #f5f5f7;
}
.services > button {
  display: flex;
  flex-direction: column;
  align-items: start;
  text-align: left;
  flex: 1 0 max(230px, 24cqw);
  background: white;
  border-radius: 22px;
  padding: 30px;
  gap: 14px;
  scroll-snap-align: start;
}
strong,
summary {
  font-size: clamp(21px, 2cqw, 32px);
  font-weight: 650;
}
b,
dialog button {
  border-radius: 50%;
  background: #25262a;
  color: white;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  font-size: 22px;
}
b {
  margin: 32px 0 0 auto;
}
dialog {
  margin: auto;
  border: 0;
  padding: 0;
  border-radius: 26px;
  width: min(90vw, 580px);
  max-height: 88dvh;
  color: #1d1d1f;
  box-shadow: 0 22px 80px #0002;
  overscroll-behavior: contain;
}
dialog::backdrop {
  background: #18191e5c;
  backdrop-filter: blur(12px);
}
dialog div {
  padding: clamp(24px, 5vw, 36px);
}
dialog button {
  float: right;
  margin-left: 16px;
  background: #f0f0f2;
  color: #57575c;
}
.explore {
  padding: 4% 6%;
  background: #f5f5f7;
  border-radius: 24px;
}
details {
  padding: 24px 0;
  border-bottom: 1px solid #d4d4d7;
}
summary {
  cursor: pointer;
}
p {
  font-size: 17px;
  line-height: 1.65;
  margin: 16px 0 0;
}
</style>
