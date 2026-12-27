<template>
  <div ref="containerRef" class="video-track" :class="{ 'scroll-video': animated }">
    <div ref="stageRef" class="video-player-container" :class="{ 'is-playing': isPlaying }">
      <video
        ref="videoRef"
        :src="src"
        :poster="poster"
        class="video-player"
        :muted="muted"
        :loop="loop"
        playsinline
        webkit-playsinline
        :autoplay="autoplay && !animated"
        :aria-label="title || '视频'"
        @play="handlePlay"
        @pause="handlePause"
        @loadedmetadata="handleLoadedMetadata"
      >
        您的浏览器不支持视频播放
      </video>
      <!-- 文字镂空效果：渐变色背景层，文字部分透明 -->
      <div v-if="animated" class="video-text-overlay" aria-hidden="true">
        <svg class="mask-svg" width="100%" height="100%">
          <defs>
            <linearGradient :id="`gradient-${maskId}`" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" :stop-color="gradientColors.start" />
              <stop offset="50%" :stop-color="gradientColors.mid" />
              <stop offset="100%" :stop-color="gradientColors.end" />
            </linearGradient>
            <mask :id="maskId" maskUnits="userSpaceOnUse">
              <rect width="100%" height="100%" fill="white" />
              <text
                ref="maskTextRef"
                x="50%"
                y="50%"
                dominant-baseline="central"
                text-anchor="middle"
                class="mask-text"
              >
                {{ title }}
              </text>
            </mask>
          </defs>
          <rect
            width="100%"
            height="100%"
            :fill="`url(#gradient-${maskId})`"
            :mask="`url(#${maskId})`"
          />
        </svg>
      </div>
      <div v-else-if="title && richHtml" class="static-title" v-html="richHtml"></div>
      <div v-else-if="title" class="static-title">{{ title }}</div>
      <!-- 右上角播放控件 -->
      <div class="video-controls" v-if="showControls" :class="{ 'is-visible': showControls }">
        <el-button
          :icon="isPlaying ? VideoPause : VideoPlay"
          :aria-label="isPlaying ? '暂停视频' : '播放视频'"
          circle
          size="large"
          class="play-button"
          @click="togglePlay"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, onActivated, onDeactivated } from 'vue'
import { VideoPlay, VideoPause } from '@element-plus/icons-vue'
import { useScrollAnimation } from '@/composables/useScrollAnimation'

const props = defineProps({
  scrollEffect: { type: Boolean, default: true },
  // 视频高度
  height: {
    type: String,
    default: '100vh'
  },
  // 视频源地址
  src: {
    type: String,
    required: true
  },
  // 封面图
  poster: {
    type: String,
    default: ''
  },
  // 是否静音（自动播放需要静音）
  muted: {
    type: Boolean,
    default: true
  },
  // 是否循环播放
  loop: {
    type: Boolean,
    default: true
  },
  // 是否自动播放
  autoplay: {
    type: Boolean,
    default: true
  },
  // 是否显示控件
  showControls: {
    type: Boolean,
    default: true
  },
  // 镂空文字内容
  richHtml: String,
  text: {
    type: String,
    default: ''
  },
  // 渐变色配置
  gradientColors: {
    type: Object,
    default: () => ({
      start: '#000',
      mid: '#000',
      end: '#000'
    })
  }
})

const videoRef = ref(null)
const isPlaying = ref(false)
const containerRef = ref(null)
const maskTextRef = ref(null)

// 生成唯一的 mask ID（避免多个组件实例冲突）
const maskId = ref(`text-mask-${Math.random().toString(36).substr(2, 9)}`)

// 渐变色配置（支持通过 props 传入或使用默认值）
const gradientColors = computed(() => props.gradientColors)

const stageRef = ref(null)
const title = computed(() => props.text.trim())
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const reduced = ref(motion.matches)
const animated = computed(() => !!title.value && props.scrollEffect && !reduced.value)
const updateMotion = () => {
  reduced.value = motion.matches
}

useScrollAnimation(containerRef, maskTextRef, {
  enabled: animated,
  text: title,
  minScale: 16,
  maxScale: 1,
  scrub: true
})

const handlePlay = () => {
  isPlaying.value = true
}
const handlePause = () => {
  isPlaying.value = false
}
const active = ref(false)
const inView = ref(false)
const pausedByUser = ref(false)
const manualPlay = ref(false)
let visibility

function syncPlayback() {
  const video = videoRef.value
  if (!video) return
  const requested = manualPlay.value || (props.autoplay && !pausedByUser.value)
  if (!active.value || document.hidden || !requested || (animated.value && !inView.value)) {
    video.pause()
    return
  }
  video.muted = props.muted
  video.play().catch(() => {
    // 低电量模式等可能禁止自动播放，仍可使用播放按钮。
    isPlaying.value = !video.paused
  })
}
const handleLoadedMetadata = syncPlayback
function togglePlay() {
  pausedByUser.value = !videoRef.value.paused
  manualPlay.value = !pausedByUser.value
  syncPlayback()
}

watch(
  () => props.src,
  () => {
    pausedByUser.value = false
    manualPlay.value = false
    videoRef.value?.load()
    syncPlayback()
  },
  { flush: 'post' }
)
watch([active, animated, inView, () => props.autoplay], syncPlayback, { flush: 'post' })

onMounted(() => {
  active.value = true
  motion.addEventListener('change', updateMotion)
  document.addEventListener('visibilitychange', syncPlayback)
  visibility = new IntersectionObserver(
    ([entry]) => {
      inView.value = entry.isIntersecting && entry.intersectionRatio >= 0.01
    },
    { threshold: 0.01 }
  )
  visibility.observe(stageRef.value)
})
onActivated(() => {
  active.value = true
})
onDeactivated(() => {
  active.value = false
  videoRef.value?.pause()
})
onBeforeUnmount(() => {
  visibility?.disconnect()
  motion.removeEventListener('change', updateMotion)
  document.removeEventListener('visibilitychange', syncPlayback)
  videoRef.value?.pause()
})

// 暴露方法供父组件调用
defineExpose({
  play: () => videoRef.value?.play(),
  pause: () => videoRef.value?.pause(),
  toggle: togglePlay,
  video: videoRef
})
</script>

<style lang="scss" scoped>
.video-track:not(.scroll-video) {
  display: contents;
}
.scroll-video {
  --stage-height: var(--video-viewport, 100vh);
  @supports (height: 100dvh) {
    --stage-height: var(--video-viewport, 100dvh);
  }
  height: calc(var(--stage-height) * 2.5);
  position: relative;
  background: black;
  isolation: isolate;
}
.scroll-video > .video-player-container {
  position: sticky;
  top: 0;
  height: var(--stage-height);
  margin: 0;
  .video-player {
    height: 100% !important;
  }
}
.static-title {
  position: absolute;
  inset: auto 0 0;
  padding: 30px 16px 16px;
  background: linear-gradient(transparent, #0009);
  color: white;
  font-size: 18px;
  font-weight: 600;
  pointer-events: none;
}
.video-player-container {
  position: relative;
  overflow: hidden;
  background-color: #000;
  margin-bottom: var(--gutter-width);

  .video-player {
    width: 100% !important;
    height: v-bind(height) !important;
    object-fit: cover;
    display: block;
  }

  .video-controls {
    position: absolute;
    top: 16px;
    right: 16px;
    z-index: 10;
    transition: opacity 0.3s ease;

    &.is-visible {
      opacity: 1;
    }

    .play-button {
      background-color: rgba(0, 0, 0, 0.5);
      border: none;
      color: #fff;
      backdrop-filter: blur(4px);
      transition: all 0.3s ease;
      font-size: 40px;
      width: 40px;

      &:hover {
        background-color: rgba(0, 0, 0, 0.7);
        transform: scale(1.1);
      }

      &:active {
        transform: scale(0.95);
      }
    }
  }

  // 播放状态样式
  &.is-playing {
    .video-controls {
      opacity: 0.7;

      &:hover {
        opacity: 1;
      }
    }
  }

  // 文字镂空效果：纯色背景层，文字部分透明
  .video-text-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 5;
    opacity: 0;
    pointer-events: none; // 不阻挡视频交互
    overflow: hidden;
    // 蒙层位于 SVG 下方，仅透过字形提亮暗色视频。
    background: rgb(255 255 255 / var(--text-light, 0));

    // SVG mask 实现真正的镂空
    .mask-svg {
      width: 100%;
      height: 100%;
      display: block;

      .mask-text {
        font-size: 72px;
        font-weight: 900;
        letter-spacing: 0.015em;
        transform-box: view-box;
        text-transform: uppercase;
        fill: black; // mask 中黑色表示透明，白色表示不透明
        font-family: var(--app-font-family, 'SF Pro', sans-serif);
        transform-origin: 50% 50%; // 设置缩放中心点（SVG transform 的默认中心点）
        will-change: transform; // 优化性能
      }
    }
  }
}
</style>
