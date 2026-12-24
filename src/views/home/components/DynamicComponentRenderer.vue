<template>
  <!-- 根据 displayType 动态渲染组件 -->
  <div
    v-for="component in rendered"
    :key="component.instanceId || component._id || component.name"
    :class="{ 'flow-block': component.instanceId }"
    :style="blockStyle(component)"
  >
    <FeatureBlock v-if="['headline', 'metrics', 'spotlight'].includes(component.displayType)" :block="component" />
    <div v-else-if="component.displayType === 'text'" class="plain-text">
      {{ component.inline.text }}
    </div>
    <figure v-else-if="component.displayType === 'image'" class="single-image">
      <img :src="component.items[0]?.media.url" :alt="component.inline.text" />
      <figcaption v-if="component.inline.text">{{ component.inline.text }}</figcaption>
    </figure>
    <ArticleBody v-else-if="component.content" :article="component.content" />
    <Header
      v-else-if="component.displayType === 'header'"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />
    <Footer
      v-else-if="component.displayType === 'footer'"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />
    <!-- carousel: 轮播图 -->
    <ImageCarousel
      :autoplay="component.props?.autoplay"
      :interval="component.props?.interval"
      :height="component.style?.height"
      v-else-if="component.displayType === DISPLAY_TYPES.CAROUSEL && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- grid: 网格布局 -->
    <Desccard
      v-else-if="component.displayType === DISPLAY_TYPES.GRID && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- list: 列表布局 -->
    <Bigner
      v-else-if="component.displayType === DISPLAY_TYPES.LIST && component.isActive"
      :items="getComponentItemsData(component)"
      :link="component.link"
    />

    <!-- scroll-snap: 滚动快照 -->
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
      :showControls="getVideoShowControls(component)"
      :muted="getVideoMuted(component)"
      :loop="getVideoLoop(component)"
      :autoplay="component.props?.autoplay ?? getVideoAutoplay(component)"
    />

    <!-- markdown: Markdown 预览/编辑 -->
    <MarkdownPreview
      v-else-if="component.displayType === DISPLAY_TYPES.MARKDOWN && component.isActive"
      :src="getMarkdownSrc(component)"
      :height="getMarkdownHeight(component)"
      :maxHeight="getMarkdownMaxHeight(component)"
      :editable="getMarkdownEditable(component)"
    />
  </div>
</template>

<script setup>
import ArticleBody from '@/components/ArticleBody.vue'
import Header from './Header.vue'
import Footer from './Footer.vue'
function blockStyle(component) {
  if (!component.instanceId) return { display: 'contents' }
  const style = component.style || {}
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
    height: scrollVideo ? undefined : px(style.height),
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
import ScrollSnapCarousel from '@/views/home/components/ScrollSnapCarousel.vue'
import SeamlessCarousel from '@/views/home/components/SeamlessCarousel.vue'
import Desccard from '@/views/home/components/Desccard.vue'
import Bigner from '@/views/home/components/Bigner.vue'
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

import FeatureBlock from './FeatureBlock.vue'
import { normalizeBlock } from '@/config/inlineBlocks'
const props = defineProps({
  canvas: Boolean,
  components: {
    type: Array,
    required: true,
    default: () => []
  }
})
const rendered = computed(() => props.components.map(normalizeBlock))
</script>
<style scoped>
.flow-block {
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
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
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
