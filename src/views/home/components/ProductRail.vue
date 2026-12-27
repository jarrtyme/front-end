<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

const props = defineProps({ block: { type: Object, required: true } })
const track = ref()
const category = ref('')
const start = ref(true)
const end = ref(true)
const products = computed(() =>
  props.block.items.map(({ media, link }, i) => {
    const file = props.block.inline.files[i]
    const card = props.block.inline.cards?.find(c => c.file === file)
    const colors = (card?.colors || '')
      .split(/[,，\s]+/)
      .filter(c => /^#([a-f\d]{3}|[a-f\d]{6})$/i.test(c))
    const caption = i === 0 && !props.block.richHtml && !card ? props.block.inline.text : ''
    return {
      ...card,
      title: card?.title || caption,
      media,
      link,
      colors,
      category: card?.category?.trim()
    }
  })
)
const categories = computed(() => [...new Set(products.value.map(p => p.category).filter(Boolean))])
const visible = computed(() =>
  products.value.filter(p => !category.value || p.category === category.value)
)
const hasColors = computed(() => visible.value.some(p => p.colors.length))
const hasBadge = computed(() => visible.value.some(p => p.badge))
function safeLink(value) {
  if (!value) return
  try {
    const url = new URL(value, window.location.origin)
    if (['http:', 'https:'].includes(url.protocol)) return url.href
  } catch {
    return
  }
}
function measure() {
  const el = track.value
  if (!el) return
  start.value = el.scrollLeft < 1
  end.value = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
}
function move(direction) {
  const el = track.value
  const step = el.children[1].offsetLeft - el.children[0].offsetLeft
  el.scrollBy({ left: direction * step })
}
watch(categories, values => {
  if (!values.includes(category.value)) category.value = ''
})
watch(
  [category, () => visible.value.length],
  () => {
    track.value?.scrollTo({ left: 0, behavior: 'instant' })
    measure()
  },
  { flush: 'post' }
)
let observer
onMounted(() => {
  observer = new ResizeObserver(measure)
  observer.observe(track.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="catalog" :class="{ compact: block.widthMode === 'narrow' }">
    <div v-if="categories.length" class="filters">
      <button
        v-for="name in ['', ...categories]"
        :key="name"
        :aria-pressed="category === name"
        @click="category = name"
      >
        {{ name || '所有产品' }}
      </button>
    </div>
    <div ref="track" class="track" tabindex="0" aria-label="商品展示" @scroll="measure">
      <article v-for="p in visible" :key="p.media.url">
        <div class="picture">
          <img
            v-if="p.media.type === 'image'"
            :data-image-link="p.link"
            :src="p.media.url"
            :alt="p.title || ''"
            loading="lazy"
          />
          <video v-else :src="p.media.url" controls playsinline muted preload="metadata" />
        </div>
        <div v-if="hasColors" class="colors">
          <i v-for="(color, i) in p.colors" :key="i" :style="{ backgroundColor: color }" />
        </div>
        <small v-if="hasBadge">{{ p.badge }}</small>
        <h2 v-if="p.title || p.subtitle">
          {{ p.title }}<span>{{ p.subtitle }}</span>
        </h2>
        <p v-if="p.description">{{ p.description }}</p>
        <div v-if="p.price" class="price">{{ p.price }}</div>
        <div v-if="safeLink(p.detail) || safeLink(p.buy)" class="links">
          <a v-if="safeLink(p.detail)" class="detail" :href="safeLink(p.detail)">进一步了解</a>
          <a v-if="safeLink(p.buy)" :href="safeLink(p.buy)">购买 ›</a>
        </div>
      </article>
    </div>
    <div v-if="visible.length > 1 && !(start && end)" class="controls">
      <button aria-label="上一张" :disabled="start" @click="move(-1)"><ArrowLeft /></button>
      <button aria-label="下一张" :disabled="end" @click="move(1)"><ArrowRight /></button>
    </div>
  </section>
</template>

<style scoped>
.catalog {
  container-type: inline-size;
  background: #f5f5f7;
  color: #1d1d1f;
  padding: clamp(24px, 3%, 52px) 0;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
}
button,
a {
  font: inherit;
  cursor: pointer;
  border: 0;
  border-radius: 99px;
  text-decoration: none;
}
.filters,
.track {
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
}
.filters {
  width: fit-content;
  max-width: 88%;
  margin: 0 6% clamp(24px, 3cqw, 52px);
  background: #e8e8ed;
  border-radius: 40px;
  padding: 6px;
  box-sizing: border-box;
}
.filters button {
  background: transparent;
  color: #28282b;
  white-space: nowrap;
  padding: 12px clamp(14px, 1.5cqw, 26px);
  font-size: 15px;
}
.filters button[aria-pressed='true'] {
  color: white;
  background: #1d1d1f;
}
.track {
  gap: clamp(14px, 1.3cqw, 28px);
  padding-inline: 6%;
  scroll-padding-inline: 6%;
  scroll-snap-type: x mandatory;
}
article {
  flex: 0 0 80cqw;
  scroll-snap-align: start;
  text-align: center;
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
  min-width: 0;
}
.compact article {
  flex-basis: 66cqw;
}
@container (min-width:600px) {
  article,
  .compact article {
    flex-basis: 40cqw;
  }
}
@container (min-width:960px) {
  article,
  .compact article {
    flex-basis: 28cqw;
  }
}
@container (min-width:1280px) {
  article,
  .compact article {
    flex-basis: 24cqw;
  }
}
.picture {
  aspect-ratio: 1.48;
  background: white;
  border-radius: 16px;
  overflow: hidden;
  position: relative;
}
.picture img,
.picture video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.picture img {
  box-sizing: border-box;
  padding: 6% 9%;
  transition: transform 0.45s;
}
@media (hover: hover) {
  .picture:hover img {
    transform: scale(1.045);
  }
}
.colors,
.links,
.controls {
  display: flex;
  align-items: center;
  justify-content: center;
}
.colors {
  gap: 7px;
  margin-top: 32px;
  min-height: 12px;
  flex-wrap: wrap;
}
.colors i {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  box-shadow: inset 0 1px 2px #0004;
}
small {
  color: #b64400;
  margin: 26px 0 -14px;
  min-height: 17px;
  font-size: 12px;
  font-weight: 600;
}
h2 {
  margin: 24px 0 0;
  font-size: clamp(22px, 1.8cqw, 32px);
  line-height: 1.3;
  letter-spacing: -0.025em;
}
h2 span {
  display: block;
}
p {
  font-size: 16px;
  line-height: 1.5;
  font-weight: 600;
  margin: 28px 8% 0;
}
.price {
  font-size: 14px;
  margin: 20px 0 0;
}
.links {
  margin-top: auto;
  padding-top: 36px;
  gap: 28px;
  font-size: 15px;
}
a {
  color: #0066cc;
}
.detail {
  background: #0071e3;
  color: white;
  padding: 12px 22px;
}
.controls {
  justify-content: flex-end;
  gap: 16px;
  margin: 30px 6% 0;
}
.controls button {
  width: 36px;
  height: 36px;
  background: #e8e8ed;
  color: #545457;
  padding: 9px;
}
.controls button:disabled {
  opacity: 0.35;
  cursor: default;
}
.controls svg {
  width: 100%;
  stroke: currentColor;
  stroke-width: 55;
}
@media (prefers-reduced-motion: no-preference) {
  .track {
    scroll-behavior: smooth;
  }
}
</style>
