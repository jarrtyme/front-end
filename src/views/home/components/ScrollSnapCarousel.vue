<template>
  <div class="scroll-snap-carousel-wrapper">
    <div ref="scrollContainer" class="scroll-snap-container" @scroll="handleScroll">
      <div class="scroll-snap-content">
        <!-- <div class="scroll-snap-item-left" :style="{ width: gap + 'px' }"></div> -->
        <div
          v-for="(item, index) in items"
          :key="index"
          :ref="el => setItemRef(el, index)"
          class="scroll-snap-item"
        >
          <slot name="item" :item="item" :index="index">
            <div class="default-item-content">
              <div
                class="default-item"
                :class="{ clickable: isClickable(item) }"
                @click="handleItemClick(item)"
              >
                <img
                  v-if="isImage(item)"
                  :src="item.url"
                  :alt="item.originalName || `Image ${index + 1}`"
                />
                <VideoPlayer
                  v-else-if="isVideo(item)"
                  :src="item.url"
                  :height="videoHeight"
                  :muted="true"
                  :loop="true"
                  :autoplay="true"
                  :showControls="false"
                />
              </div>
              <div class="default-item-content-text">
                <template v-for="(desc, index) in item.des" :key="index">
                  <h2 v-if="index === 0">{{ desc.text }}</h2>
                  <p v-else>{{ desc.text }}</p>
                </template>
              </div>
            </div>
          </slot>
        </div>
      </div>
    </div>

    <!-- 可选的导航箭头 -->
    <div v-if="showArrows" class="carousel-arrows">
      <el-icon v-show="!atStart" class="arrow left-arrow" @click="scrollToPrev">
        <ArrowLeft />
      </el-icon>
      <el-icon v-show="!atEnd" class="arrow right-arrow" @click="scrollToNext">
        <ArrowRight />
      </el-icon>
    </div>

    <!-- 可选的指示器 -->
    <div v-if="showIndicators" class="carousel-indicators">
      <span
        v-for="(item, index) in items"
        :key="index"
        class="indicator"
        :class="{ active: currentIndex === index }"
        @click="scrollToIndex(index)"
      ></span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import { isImage, isVideo } from '@/composables/useMediaType'
import { handleItemClick as handleItemClickUtil } from '@/utils/linkHandler'

const router = useRouter()

const props = defineProps({
  // 轮播数据
  items: {
    type: Array,
    required: true,
    default: () => []
  },
  widthMode: {
    type: String,
    default: 'wide',
    validator: value => ['wide', 'narrow'].includes(value)
  },
  height: {
    type: Number,
    default: 400
  },
  // 项目之间的间距（px）
  gap: {
    type: Number,
    default: 20
  },
  // 是否显示箭头
  showArrows: {
    type: Boolean,
    default: true
  },
  // 是否显示指示器
  showIndicators: {
    type: Boolean,
    default: true
  },
  // 滚动对齐方式：start, center, end
  snapAlign: {
    type: String,
    default: 'start',
    validator: value => ['start', 'center', 'end'].includes(value)
  },
  // 组件级别的链接
  link: {
    type: String,
    default: ''
  }
})

// 判断是否可点击
const isClickable = item => {
  return !!(item?.link || props.link)
}

// 处理点击事件
const handleItemClick = item => {
  handleItemClickUtil(item, props.link, router)
}

const scrollContainer = ref(null)
const currentIndex = ref(0)
const atStart = ref(true)
const atEnd = ref(true)
const itemRefs = ref([])

// 计算视频高度（与图片容器一致，height 的 80%）
const videoHeight = computed(() => {
  return `${props.height * 0.8}px`
})

// 设置 item ref
const setItemRef = (el, index) => {
  itemRefs.value[index] = el
}

const cardWidth = computed(() => props.widthMode === 'narrow' ? '68cqw' : '88cqw')

function handleScroll() {
  const container = scrollContainer.value
  if (!container) return
  const { scrollLeft, scrollWidth, clientWidth } = container
  atStart.value = scrollLeft <= 1
  atEnd.value = scrollLeft + clientWidth >= scrollWidth - 1
  const step = itemRefs.value[1]?.offsetLeft - itemRefs.value[0]?.offsetLeft
  currentIndex.value = step > 0 ? Math.round(scrollLeft / step) : 0
}

let observer
onMounted(() => {
  observer = new ResizeObserver(handleScroll)
  observer.observe(scrollContainer.value)
  observer.observe(scrollContainer.value.firstElementChild)
})
onBeforeUnmount(() => observer?.disconnect())

function scrollToIndex(index) {
  const item = itemRefs.value[index]
  if (item) scrollContainer.value.scrollTo({ left: item.offsetLeft })
}

const scrollToPrev = () => scrollToIndex(currentIndex.value - 1)
const scrollToNext = () => scrollToIndex(currentIndex.value + 1)
</script>

<style lang="scss" scoped>
.scroll-snap-carousel-wrapper {
  position: relative;
  container-type: inline-size;
  margin: var(--mgm-gap) auto;
}

.scroll-snap-container {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  /* 隐藏滚动条但保持滚动功能 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */

  /* Chrome, Safari, Opera - 隐藏滚动条 */
  &::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
    background: transparent;
  }

  &::-webkit-scrollbar-track {
    display: none;
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    display: none;
    background: transparent;
  }
}

.scroll-snap-content {
  display: flex;
  gap: v-bind('gap + "px"');
  padding: 0;
  width: max-content;
  position: relative;
}

.scroll-snap-item {
  scroll-snap-align: v-bind('snapAlign');
  scroll-snap-stop: always;
  height: 100%;
  margin-top: var(--gutter-width);
  flex: none;


}

.default-item-content {
  height: v-bind('height + "px"');
  width: v-bind(cardWidth);

  @container (min-width: 600px) {
    width: calc((100cqw - v-bind('gap + "px"')) / 2);
  }

  @container (min-width: 960px) {
    width: calc((100cqw - 2 * v-bind('gap + "px"')) / 3);
  }
  display: flex;
  flex-direction: column;
  align-items: center;
  .default-item-content-text {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: var(--gutter-width);
  }
  .default-item {
    overflow: hidden;
    position: relative;
    border-radius: 24px;
    height: 80%;
    width: 100%;

    &.clickable {
      cursor: pointer;
      transition: opacity 0.3s ease;

      &:hover {
        opacity: 0.95;
      }
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }
    :deep(.video-player-container) {
      width: 100%;
      height: 100%;
      margin-bottom: 0;
    }
  }
}

/* 箭头样式 */
.carousel-arrows {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 100%;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
  padding: 0 16px;
  z-index: 10;
}

.arrow {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 20px;
  color: #475669;
  pointer-events: all;
}

.arrow:hover {
  background-color: rgba(255, 255, 255, 1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transform: scale(1.1);
}

.arrow:active {
  transform: scale(0.95);
}

/* 指示器样式 */
.carousel-indicators {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
  z-index: 10;
}

.indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: all 0.3s ease;
}

.indicator.active {
  background-color: rgba(0, 0, 0, 0.8);
  width: 24px;
  border-radius: 4px;
}

.indicator:hover {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
