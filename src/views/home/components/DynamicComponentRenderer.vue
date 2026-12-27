<template>
  <!-- 根据 displayType 动态渲染组件 -->
  <div
    v-for="component in rendered"
    :key="component.instanceId || component._id || component.name"
    v-reveal="!canvas && component.displayType !== 'header' && !isScrollVideo(component)"
    :class="{ 'flow-block': component.instanceId, 'motion-block': !canvas && !isScrollVideo(component) && component.displayType !== 'header' }"
    @click.capture="follow($event, component)"
    :data-layout="component.displayType"
    :data-section="component.inline?.kind"
    :style="blockStyle(component)"
  >
    <h2 v-if="component.props?.showTitle && component.inline" class="module-title">
      {{ definition(component.inline.kind)?.label }}
    </h2>
    <LinkButton v-if="!['image', 'split', 'spotlight'].includes(component.displayType)"
      :block="component" :canvas="canvas" @move="emit('move', $event)" />
    <CollectionBlock v-if="['jump', 'benefits', 'explore'].includes(component.inline?.kind)"
      :block="component" :sections="previewSections?.length ? previewSections : rendered" />
    <ShowcaseBlock v-else-if="['quote', 'split', 'mosaic'].includes(component.inline?.kind)" :block="component">
      <LinkButton :block="component" :canvas="canvas" @move="emit('move', $event)" />
    </ShowcaseBlock>
    <FeatureBlock v-else-if="['headline', 'metrics', 'spotlight'].includes(component.displayType)" :block="component">
      <LinkButton :block="component" :canvas="canvas" @move="emit('move', $event)" />
    </FeatureBlock>
    <div v-else-if="component.displayType === 'text'" class="plain-text">
      <div v-if="component.richHtml" v-html="component.richHtml"></div>
      <template v-else>{{ component.inline.text }}</template>
    </div>
    <figure v-else-if="component.displayType === 'image'" class="single-image">
      <div class="image-frame">
        <img :src="component.items[0]?.media.url" :alt="component.inline.text" />
        <LinkButton :block="component" :canvas="canvas" @move="emit('move', $event)" />
      </div>
      <figcaption v-if="component.richHtml" v-html="component.richHtml"></figcaption>
      <figcaption v-else-if="component.inline.text">{{ component.inline.text }}</figcaption>
    </figure>
    <ArticleBody v-else-if="component.content" :article="component.content" />
    <Header
      :rich-html="component.richHtml"
      v-else-if="component.displayType === 'header'"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />
    <Footer
      :rich-html="component.richHtml"
      v-else-if="component.displayType === 'footer'"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />
    <!-- carousel: 轮播图 -->
    <ImageCarousel
      :class="{ 'auto-height': !component.style?.height }"
      :autoplay="!canvas && (component.props?.autoplay ?? true)"
      :interval="component.props?.interval"
      :height="component.style?.height || undefined"
      v-else-if="component.displayType === DISPLAY_TYPES.CAROUSEL && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <MediaCollection
      v-else-if="component.isActive && [DISPLAY_TYPES.GRID, DISPLAY_TYPES.LIST].includes(component.displayType)"
      :grid="component.displayType === DISPLAY_TYPES.GRID"
      :style="{ '--columns': component.props?.columns || 3 }"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- scroll-snap: 滚动快照 -->
    <ProductRail v-else-if="component.inline?.kind === 'scroll-snap'" :block="component" />
    <ScrollSnapCarousel
      v-else-if="component.displayType === DISPLAY_TYPES.SCROLL_SNAP && component.isActive"
      :items="getComponentItemsData(component)"
      :height="
        component.instanceId ? component.style?.height || 360 : getScrollSnapHeight(component)
      "
      :widthMode="getScrollSnapWidthMode(component)"
      :gap="20"
      :showArrows="true"
      :showIndicators="false"
      snapAlign="start"
      :link="component.link"
    />

    <!-- seamless: 无缝滚动 -->
    <SeamlessCarousel
      v-else-if="component.displayType === DISPLAY_TYPES.SEAMLESS && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- detail: 详情描述 -->
    <ComponentDetail
      :rich-html="component.richHtml"
      v-else-if="component.displayType === DISPLAY_TYPES.DETAIL && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- video: 视频播放器 -->
    <VideoPlayer
      v-else-if="component.displayType === DISPLAY_TYPES.VIDEO && component.isActive"
      :scroll-effect="!canvas"
      :src="getVideoSrc(component)"
      :height="getVideoHeight(component)"
      :text="getVideoText(component)"
      :rich-html="component.richHtml"
      :showControls="canvas || getVideoShowControls(component)"
      :muted="getVideoMuted(component)"
      :loop="getVideoLoop(component)"
      :autoplay="!canvas && (component.props?.autoplay ?? getVideoAutoplay(component))"
    />

    <!-- markdown: Markdown 预览/编辑 -->
    <MarkdownPreview
      v-else-if="component.displayType === DISPLAY_TYPES.MARKDOWN && component.isActive"
      :src="getMarkdownSrc(component)"
      :height="getMarkdownHeight(component)"
      :maxHeight="getMarkdownMaxHeight(component)"
      :editable="getMarkdownEditable(component)"
    />
    <div v-if="component.richHtml && ['carousel', 'grid', 'list', 'scroll-snap', 'seamless'].includes(component.displayType)"
      class="plain-text" v-html="component.richHtml"></div>
  </div>
</template>

<script setup>
import ArticleBody from '@/components/ArticleBody.vue'
import Header from './Header.vue'
import Footer from './Footer.vue'
const isScrollVideo = component =>
  component.displayType === 'video' && !!getVideoText(component).trim()

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    entry.target.classList.add('revealed')
    observer.unobserve(entry.target)
  }
}, { rootMargin: '0px 0px -4% 0px' })

const vReveal = {
  mounted(el, { value }) {
    if (value) observer.observe(el)
  },
  unmounted(el) {
    observer.unobserve(el)
  }
}

function targetUrl(component) {
  const value = component.destination
  if (/^YM_[A-Z]{18}$/.test(value)) return '/jok/' + value
  if (/^https?:\/\//i.test(value)) return value
}

function follow(event, component) {
  if (props.canvas || event.defaultPrevented) return
  const imageLink = event.target.closest('img')?.dataset.imageLink
  const url = imageLink || targetUrl(component)
  if (!url) return
  if (event.target.closest('a,button,input,select,textarea,video,summary,dialog,[role="button"],.clickable')) return
  if (window.getSelection()?.toString()) return
  event.stopPropagation()
  if (url.startsWith('/jok/')) window.location.assign(url)
  else window.open(url, '_blank', 'noopener,noreferrer')
}

function blockStyle(component) {
  if (!component.instanceId) return { display: 'contents' }
  const style = { ...component.style }
  if (['carousel', 'video'].includes(component.displayType)) style.height = 0
  if (['jump', 'benefits', 'explore', 'scroll-snap', 'quote', 'split', 'mosaic'].includes(component.inline?.kind)) style.height = 0
  const scrollVideo =
    !props.canvas && component.displayType === 'video' && !!getVideoText(component).trim()
  const px = n => (n == null ? undefined : n + 'px')
  return {
    boxSizing: 'border-box',
    backgroundColor: style.backgroundColor,
    paddingInline: px(style.paddingX),
    paddingBlock: px(style.paddingY),
    marginTop: px(style.marginTop),
    borderRadius: px(style.borderRadius),
    height: scrollVideo || !style.height ? undefined : px(style.height),
    overflow: scrollVideo
      ? 'clip'
      : style.height
        ? 'auto'
        : style.borderRadius
          ? 'hidden'
          : undefined,
    '--columns': component.props?.columns
  }
}
import ImageCarousel from '@/views/home/components/ImageCarousel.vue'
import ProductRail from './ProductRail.vue'
import ScrollSnapCarousel from '@/views/home/components/ScrollSnapCarousel.vue'
import SeamlessCarousel from '@/views/home/components/SeamlessCarousel.vue'
import MediaCollection from '@/views/home/components/MediaCollection.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import ComponentDetail from '@/views/home/components/ComponentDetail.vue'
import MarkdownPreview from '@/components/MarkdownPreview.vue'
import { DISPLAY_TYPES } from '@/config/displayType'
import {
  getComponentItemsData,
  getVideoSrc,
  getVideoHeight,
  getVideoText,
  getVideoShowControls,
  getVideoMuted,
  getVideoLoop,
  getVideoAutoplay,
  getScrollSnapHeight,
  getScrollSnapWidthMode,
  getMarkdownSrc,
  getMarkdownHeight,
  getMarkdownMaxHeight,
  getMarkdownEditable
} from '@/composables/usePageComponents'

import LinkButton from './LinkButton.vue'
import CollectionBlock from './CollectionBlock.vue'
import ShowcaseBlock from './ShowcaseBlock.vue'
import FeatureBlock from './FeatureBlock.vue'
import { definition, normalizeBlock } from '@/config/inlineBlocks'
const emit = defineEmits(['move'])
const props = defineProps({
  canvas: Boolean,
  previewSections: Array,
  components: {
    type: Array,
    required: true,
    default: () => []
  }
})
const rendered = computed(() => props.components.map(component => {
  const block = normalizeBlock(component)
  if (props.canvas) {
    return { ...block, link: '', items: block.items?.map(item => ({ ...item, link: '' })) }
  }
  if (!block.inline) return { ...block, link: targetUrl(block) || block.link }
  return {
    ...block,
    items: block.items.map(item => ({
      ...item,
      link: /^YM_[A-Z]{18}$/.test(item.link) ? '/jok/' + item.link : item.link
    }))
  }
}))
</script>
<style scoped>
.module-title {
  margin: 0;
  padding: 32px 6% 18px;
  font-size: clamp(24px, 3vw, 44px);
  letter-spacing: -.035em;
  color: #1d1d1f;
}
.flow-block, .image-frame { position: relative }
.flow-block :deep(img[data-image-link]) { cursor: pointer }
.flow-block:has(.block-link) { cursor: pointer }
@media (prefers-reduced-motion: no-preference) {
  .revealed { animation: rise .72s cubic-bezier(.2,.7,.2,1) }
  @keyframes rise {
    from { opacity: .15; translate: 0 28px }
    to { opacity: 1; translate: 0 0 }
  }
  .motion-block :deep(:is(img, button, a, h2, .metrics > div)) {
    transition: scale .4s ease, translate .35s ease, filter .35s ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .motion-block :deep(img:hover) { scale: 1.035 }
    .motion-block :deep(:is(button, a):hover) { scale: 1.045; filter: brightness(.94) }
    .motion-block :deep(:is(h2, .metrics > div):hover) { translate: 0 -4px }


  }
  .motion-block :deep(:is(button, a):active) { scale: .96 }
}
.flow-block {
  container-type: inline-size;
  display: flow-root;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  overflow-x: clip;
}
.flow-block :deep(.el-header) {
  position: relative;
  z-index: auto;
  height: auto;
}
.flow-block :deep(.header-container),
.flow-block :deep(.header-menu-text) {
  height: auto;
  min-height: var(--el-header-height-1, 52px);
  text-align: center;
}
.flow-block :deep(.media-wrapper),
.flow-block :deep(.detail-content) {
  min-width: 0;
}
.flow-block :deep(.detail-card) {
  flex-direction: column;
}
.flow-block :deep(.detail-card > div) {
  flex: auto;
}
.flow-block :deep(.scroll-snap-carousel-wrapper) {
  container-type: inline-size;
}
.flow-block :deep(.carousel-arrows) {
  left: 0;
}
.flow-block :deep(.desc-card) {
  grid-template-columns: repeat(min(2, var(--columns)), minmax(0, 1fr));
  width: 88%;
  gap: clamp(12px, 1.5cqw, 24px);
  margin: 4cqw auto;
}
@container (min-width: 640px) {
  .flow-block :deep(.desc-card) {
    grid-template-columns: repeat(min(4, var(--columns)), minmax(0, 1fr));
  }
}
@container (min-width: 1200px) {
  .flow-block :deep(.desc-card) {
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  }
}
.flow-block :deep(.desc-card .default-item),
.flow-block :deep(.bigner-item) {
  border-radius: 22px;
  height: auto;
  aspect-ratio: 4 / 5;
}
.flow-block :deep(.bigner-wrapper) {
  width: 88%;
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  margin: 4cqw auto;
}
.flow-block :deep(.bigner-item) { margin: 0; aspect-ratio: 1.5 }
.flow-block :deep(.desc-card img),
.flow-block :deep(.bigner-item img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.flow-block :deep(.detail-card) {
  background: #f5f5f7;
  box-shadow: none;
  border-radius: 26px;
  padding: clamp(18px, 3cqw, 48px);
}
.flow-block :deep(.detail-card .primary-text) {
  font-size: clamp(24px, 3cqw, 44px);
  letter-spacing: -.03em;
}
.flow-block :deep(.seamless-carousel .default-item) {
  width: clamp(220px, 32cqw, 520px);
  height: auto;
  aspect-ratio: 1.5;
  border-radius: 20px;
}
.flow-block :deep(.image-carousel-wrapper) {
  width: 100%;
  margin: 0;
}
.flow-block :deep(.auto-height .el-carousel__container) {
  height: clamp(320px, 48cqw, 760px) !important;
}
.flow-block :deep(.carousel-image) { object-fit: cover }
.flow-block :deep(.carousel-arrows .arrow) {
  border-radius: 50%;
  background: #ededf0dd;
  color: #27272a;
}
.flow-block :deep(.footer-content) {
  padding: 42px 6%;
  background: #f5f5f7;
  color: #515154;
}
.flow-block :deep(.header-menu-text) {
  font-size: 21px;
  font-weight: 600;
}
.flow-block :deep(.services > button) {
  padding: clamp(24px, 3cqw, 50px);
  min-height: 260px;
}
.flow-block :deep(.explore) {
  margin: 4cqw 6%;
  padding: 4cqw;
}
.flow-block :deep(.catalog) { padding-block: clamp(40px, 5cqw, 80px) }
.flow-block :deep(.catalog .picture) { border-radius: 22px }
.flow-block :deep(.catalog .links) { flex-wrap: wrap }
.flow-block :deep(.catalog .detail) { padding: 12px 22px }
.flow-block :deep(.catalog .track) { scroll-padding-inline: 6% }
.flow-block :deep(.catalog .filters) { margin-bottom: clamp(28px, 3cqw, 54px) }
.flow-block :deep(.catalog .controls) { margin-top: 36px }
.flow-block :deep(.catalog .controls button) { width: 42px; height: 42px }
.flow-block :deep(.metrics > div) { padding: 40px 28px; text-align: center }
.flow-block :deep(.metrics) { gap: 18px }
.flow-block :deep(.quote) { background: #121214 }
.flow-block :deep(.block-link) { min-height: 44px }
.flow-block :deep(.block-link:hover) { filter: brightness(.94) }
.flow-block[data-layout="text"] { padding-block: 24px; }
.flow-block[data-layout="markdown"] { padding-inline: 6%; }
.flow-block[data-layout="video"] :deep(video) { max-width: 100%; }
.flow-block[data-layout="image"] .single-image figcaption {
  text-align: center;
  padding: 18px 6%;
  font-size: 17px;
  color: #515154;
}

@container (min-width: 600px) {

  .flow-block :deep(.detail-card) {
    flex-direction: row;
  }
  .plain-text {
    font-size: 20px;
    padding-inline: 5%;
  }
}
@container (min-width: 1024px) {

  .plain-text {
    font-size: 24px;
    max-width: 980px;
    margin-inline: auto;
  }
}
.plain-text,
.single-image figcaption {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.7;
  text-align: left;
}
.single-image {
  margin: 0;
}
.single-image img {
  width: 100%;
  height: auto;
  display: block;
}
.single-image figcaption {
  padding: 8px 14px;
  font-size: 14px;
}
</style>
