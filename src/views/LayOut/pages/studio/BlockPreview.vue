<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { definition, assetUrl } from '@/config/inlineBlocks'
import DynamicComponentRenderer from '@/views/home/components/DynamicComponentRenderer.vue'

const props = defineProps({ block: Object, files: Array, large: Boolean })
const frame = ref()
const scale = ref(1)
const kind = computed(() => props.block.inline.kind)
const example = computed(() => {
  const type = definition(kind.value)
  const count = type.textOnly ? 0 : type.single ? 1 : 4
  const files = Array.from({ length: count }, (_, index) =>
    props.files.length ? props.files[index % props.files.length] : ''
  )
  const inline = { ...props.block.inline, files }
  if (kind.value === 'scroll-snap') {
    inline.cards = files.map((file, i) => ({ file, title: ['晨光', '山野', '海岸', '城市'][i] }))
  }
  return {
    ...props.block,
    inline,
    instanceId: 'sample',
    isActive: true,
    style: { ...props.block.style, marginTop: 0 },
    props: { ...props.block.props, autoplay: false }
  }
})
const sections = computed(() =>
  kind.value === 'jump'
    ? ['spotlight', 'scroll-snap', 'benefits'].map(kind => ({
        inline: { kind, text: '', files: [] },
        instanceId: kind
      }))
    : []
)
let observer
onMounted(() => {
  if (props.large) return
  observer = new ResizeObserver(([entry]) => {
    scale.value = entry.contentRect.width / 760
  })
  observer.observe(frame.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="frame" class="frame" :class="{ large }">
    <div class="stage" inert :style="large ? undefined : { transform: 'scale(' + scale + ')' }">
      <div v-if="kind === 'video'" class="video-example">
        <img v-if="files.length" :src="assetUrl(files[0])" alt="" />
        <span>▶</span>
        <strong>{{ example.inline.text }}</strong>
      </div>
      <DynamicComponentRenderer
        v-else
        canvas
        :components="[example]"
        :preview-sections="sections"
      />
    </div>
  </div>
</template>

<style scoped>
.frame {
  position: relative;
  width: 100%;
  aspect-ratio: 1.65;
  overflow: hidden;
  background: #f5f5f7;
  pointer-events: none;
}
.stage {
  position: absolute;
  width: 760px;
  top: 0;
  left: 0;
  transform-origin: top left;
}
.large {
  aspect-ratio: auto;
  max-height: 60dvh;
  overflow: auto;
  pointer-events: auto;
}
.large .stage {
  width: 100%;
  position: static;
}
.video-example {
  position: relative;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 20px;
  color: white;
  font-size: 38px;
  aspect-ratio: 16 / 9;
  background: linear-gradient(135deg, #122338, #657d92);
}
.video-example img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: brightness(0.65);
}
.video-example span,
.video-example strong {
  position: relative;
}
.video-example span {
  font-size: 25px;
  border-radius: 50%;
  padding: 16px 21px;
  background: #ffffff40;
}
.frame :deep(.cover) {
  min-height: 420px;
}
.frame :deep(.mosaic) {
  padding-top: 24px;
}
.frame :deep(.catalog) {
  padding-top: 24px;
}
.frame :deep(.catalog .picture) {
  aspect-ratio: 1.2;
}
.frame :deep(.catalog h2) {
  margin-top: 12px;
}
.frame :deep(.flow-block) {
  min-height: 120px;
}
.frame :deep(.plain-text) {
  padding: 52px;
  font-size: 27px;
}
.frame :deep(img[src='']) {
  visibility: hidden;
}
.frame :deep(.image-frame) {
  min-height: 320px;
}
.frame :deep(.image-frame img) {
  max-height: 420px;
  object-fit: cover;
}
.frame :deep(figure),
.frame :deep(.default-item),
.frame :deep(.picture),
.frame :deep(.media-wrapper) {
  background: linear-gradient(150deg, #a2bacc, #e8c4a3);
}
.frame :deep(figure:nth-child(even)),
.frame :deep(.default-item:nth-child(even)) {
  background: linear-gradient(145deg, #b7c6ac, #536665);
}
</style>
