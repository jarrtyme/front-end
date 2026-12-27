<script setup>
import { computed } from 'vue'
import { richLines } from '@/config/inlineBlocks'

const props = defineProps({ block: { type: Object, required: true } })
const formatted = computed(() => richLines(props.block.richHtml))
const lines = computed(() => props.block.inline.text.trim().split('\n'))
</script>

<template>
  <section class="showcase" :class="[block.displayType, { 'image-right': block.inline.imagePosition === 'right' }]">
    <figure v-for="{ media, link } in block.items" :key="media.url">
      <img :data-image-link="link" :src="media.url" :alt="lines[0]" loading="lazy" />
      <slot v-if="block.displayType === 'split'" />
    </figure>
    <div v-if="lines[0]" class="copy">
      <h2 v-if="formatted.length" v-html="formatted[0].innerHTML"></h2>
      <h2 v-else>{{ lines[0] }}</h2>
      <template v-if="formatted.length">
        <p v-for="(line, index) in formatted.slice(1)" :key="index" v-html="line.innerHTML"></p>
      </template>
      <p v-else-if="lines.length > 1">{{ lines.slice(1).join('\n') }}</p>
    </div>
  </section>
</template>

<style scoped>
.showcase {
  display: grid;
  gap: 14px;
  color: #1d1d1f;
  background: #f5f5f7;
  overflow-wrap: anywhere;
}
.copy { padding: clamp(36px, 6cqw, 104px); align-self: center }
h2 { margin: 0; font-size: clamp(32px, 4.2cqw, 68px); line-height: 1.15; letter-spacing: -.035em }
p { margin: 12px 0 0; white-space: pre-line; font-size: clamp(16px, 1.6cqw, 24px); color: #646469 }
.quote { text-align: center; background: #151518; color: #fff }
.quote .copy { padding-block: 14cqw }
.quote p { color: #bdbdc5 }
figure { margin: 0; overflow: hidden; position: relative; min-height: clamp(320px, 42cqw, 680px) }
img { position: absolute; width: 100%; height: 100%; object-fit: cover }
.mosaic { padding: 5cqw 6cqw; grid-template-columns: repeat(2, 1fr); grid-auto-flow: dense }
.mosaic figure { border-radius: 22px; min-height: 0; aspect-ratio: 1 }
.mosaic figure:first-child,.mosaic .copy { grid-column: 1 / -1 }
.mosaic figure:first-child { aspect-ratio: 1.6 }
.mosaic .copy { padding: 0 0 2cqw; grid-row: 1 }
@container (min-width: 720px) {
  .split { grid-template-columns: 1fr 1fr; gap: 0 }
  .split.image-right figure { order: 1 }
  .split .copy { text-align: center }
  .mosaic .copy { grid-column: 1 / -1 }
  .mosaic { grid-template-columns: repeat(4, 1fr) }
  .mosaic figure:first-child { grid-column: span 2; grid-row: span 2; aspect-ratio: 1 }
}
</style>
