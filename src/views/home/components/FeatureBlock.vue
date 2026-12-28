<script setup>
import { computed } from 'vue'
import { richLines as parseLines, richParts } from '@/config/inlineBlocks'

const props = defineProps({ block: { type: Object, required: true } })
const lines = computed(() => props.block.inline.text.split('\n').map(line => line.trim()).filter(Boolean))
const richLines = computed(() => parseLines(props.block.richHtml))

const metrics = computed(() => lines.value.map((line, index) => {
  if (richLines.value[index]) {
    const [valueHtml, labelHtml] = richParts(richLines.value[index], 2)
    return { valueHtml, labelHtml }
  }
  const [value, ...label] = line.split(/[|｜]/)
  return { value: value.trim(), label: label.join(' ').trim() }
}))
</script>

<template>
  <dl v-if="block.displayType === 'metrics'" class="metrics">
    <div v-for="(item, index) in metrics" :key="index">
      <dt v-if="item.labelHtml" v-html="item.labelHtml"></dt>
      <dt v-else>{{ item.label }}</dt>
      <dd v-if="item.valueHtml" v-html="item.valueHtml"></dd>
      <dd v-else>{{ item.value }}</dd>
    </div>
  </dl>
  <section v-else class="feature" :class="{ cover: block.displayType === 'spotlight' }">
    <img v-if="block.displayType === 'spotlight'" :src="block.items[0]?.media.url" alt="" />
    <slot v-if="block.displayType === 'spotlight'" />
    <div class="copy">
      <template v-if="richLines.length">
        <h2 v-html="richLines[0].innerHTML"></h2>
        <p v-for="(line, index) in richLines.slice(1)" :key="index" v-html="line.innerHTML"></p>
      </template>
      <template v-else>
      <h2>{{ lines[0] }}</h2>
      <p v-if="lines.length > 1">{{ lines.slice(1).join('\n') }}</p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.feature, .metrics {
  container-type: inline-size;
  margin: 0;
  overflow-wrap: anywhere;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
}
.feature {
  position: relative;
  display: grid;
  place-items: center;
  text-align: center;
  background: #f5f5f7;
  color: #515154;
}
.copy {
  position: relative;
  padding: clamp(48px, 6cqw, 112px) 7cqw;
}
h2 {
  margin: 0;
  font-size: clamp(36px, 5.8cqw, 88px);
  letter-spacing: -.045em;
  line-height: 1.1;
  font-weight: 700;
}
.feature:not(.cover) h2:not(:has([data-text-gradient])) {
  background-image: var(--brand-text-gradient);
  background-clip: text;
  color: transparent;
}
p {
  margin: .5em auto 0;
  max-width: 36em;
  font-size: clamp(19px, 2cqw, 28px);
  white-space: pre-line;
}
.cover {
  min-height: clamp(480px, 49cqw, 840px);
  background: #171719;
  color: white;
  overflow: hidden;
  align-items: start;
}
.cover img, .cover::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover::before {
  content: '';
  z-index: 1;
  background: linear-gradient(180deg, #000b 0%, #0008 28%, #0003 52%, transparent 76%);
}
.cover .copy {
  z-index: 2;
  padding: clamp(42px, 5cqw, 84px) 7cqw 36px;
  text-shadow: 0 2px 22px #0004;
}
.cover h2 { font-size: clamp(36px, 4.7cqw, 76px); }
.cover p { font-weight: 500; }
.cover .copy :is(h2, p),
.cover .copy :deep(:is(h2, p) *) {
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
  background-image: none !important;
  text-shadow: 0 2px 16px #0008;
}
.metrics { padding: clamp(18px, 4cqw, 64px) 6%; }
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
  gap: 12px;
}
.metrics div {
  display: flex;
  flex-direction: column-reverse;
  justify-content: center;
  gap: 8px;
  padding: 32px 20px;
  background: #f5f5f7;
  border-radius: 22px;
  color: #515154;
}
dd {
  margin: 0;
  font-size: clamp(28px, 6cqw, 54px);
  font-weight: 650;
  letter-spacing: -.04em;
  color: #1d1d1f;
}
</style>
