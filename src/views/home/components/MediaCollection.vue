<template>
  <div :class="grid ? 'desc-card' : 'bigner-wrapper'">
    <div
      v-for="(item, index) in items"
      :key="item.id || item.url || index"
      :class="[grid ? 'default-item' : 'bigner-item', { clickable: isClickable(item) }]"
      v-bind="linkAttributes(item)"
    >
      <MediaItem
        :item="item"
        :alt-text="`Image ${index + 1}`"
        video-height="var(--content-height)"
        :video-muted="true"
        :video-loop="true"
        :video-autoplay="true"
        :video-show-controls="false"
      />
    </div>
  </div>
</template>

<script setup>
import MediaItem from '@/components/MediaItem.vue'
import { useMediaLink } from '@/composables/useMediaLink'

const props = defineProps({
  grid: Boolean,
  items: {
    type: Array,
    default: () => []
  },
  // 组件级别的链接
  link: {
    type: String,
    default: ''
  }
})

const { isClickable, linkAttributes } = useMediaLink(props)
</script>

<style lang="scss" scoped>
.desc-card {
  display: grid;
  grid-gap: var(--gutter-width);
  grid-template-columns: repeat(var(--columns), 1fr);
  width: calc(
    100% - var(--double-edge-border-width) - var(--safe-area-inset-lt) - var(--safe-area-inset-rt)
  );
  left: calc(var(--edge-border-width) + var(--safe-area-inset-lt));
  margin: var(--mgm-gap) auto;
}


.bigner-wrapper {
  margin: var(--mgm-gap) auto;
}
.bigner-item {
  margin-bottom: var(--gutter-width);
}

.default-item,
.bigner-item {

  height: var(--content-height);
  width: 100%;
  overflow: hidden;
  position: relative;

  &.clickable {
    cursor: pointer;
    transition: opacity 0.3s ease;

    &:hover {
      opacity: 0.9;
    }
  }
}
</style>
