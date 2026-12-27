<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ block: Object, canvas: Boolean })
const emit = defineEmits(['move'])
const config = computed(() => props.block.props || {})
const target = computed(() => {
  const url = props.block.destination
  if (/^YM_[A-Z]{18}$/.test(url)) return '/jok/' + url
  if (/^https?:\/\//i.test(url)) return url
})
const drag = ref(null)
function start(event) {
  if (!props.canvas || !event.isPrimary || event.button !== 0) return
  event.preventDefault()
  const button = event.currentTarget
  const area = button.parentElement.getBoundingClientRect()
  const rect = button.getBoundingClientRect()
  drag.value = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    width: area.width - rect.width,
    height: area.height - rect.height
  }
  button.setPointerCapture(event.pointerId)
}
function move(event) {
  if (!drag.value || !event.currentTarget.hasPointerCapture(event.pointerId)) return
  const area = event.currentTarget.parentElement.getBoundingClientRect()
  const { x, y, width, height } = drag.value
  const position = (offset, length) => Math.round(Math.max(0, Math.min(100, offset / length * 100)))
  emit('move', {
    buttonX: width > 0 ? position(event.clientX - area.left - x, width) : 50,
    buttonY: height > 0 ? position(event.clientY - area.top - y, height) : 50
  })
}
</script>

<template>
  <div v-if="target && !config.hideButton" class="button-area">
    <a class="block-link" :class="[config.buttonTheme, { draggable: canvas }]"
      :style="{ '--x': (config.buttonX ?? 50) + '%', '--y': (config.buttonY ?? 80) + '%' }"
      :href="canvas ? undefined : target" :target="target.startsWith('/') ? '_self' : '_blank'"
      rel="noopener noreferrer" draggable="false"
      @click.stop @pointerdown.stop="start" @pointermove="move"
      @lostpointercapture="drag = null">{{ config.buttonText || '查看详情' }}</a>
  </div>
</template>

<style scoped>
.button-area {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}
.block-link {
  position: absolute;
  left: var(--x);
  top: var(--y);
  translate: calc(-1 * var(--x)) calc(-1 * var(--y));
  max-width: 100%;
  padding: 11px 22px;
  border-radius: 999px;
  font: 500 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif;
  overflow-wrap: anywhere;
  text-align: center;
  background: #0071e3;
  color: white;
  text-decoration: none;
  box-shadow: 0 3px 14px #0002;
  pointer-events: auto;
}
.light { background: white; color: #1d1d1f }
.dark { background: #1d1d1f }
.draggable { touch-action: none; cursor: grab; user-select: none }
.draggable:active { cursor: grabbing }
</style>
