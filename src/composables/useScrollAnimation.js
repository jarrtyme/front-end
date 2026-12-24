import {
  computed,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  unref,
  watch
} from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// 多个视频或前面的图片同时改变高度时，只重新测量一次。
let pendingRefresh
function scheduleRefresh() {
  if (pendingRefresh) return
  pendingRefresh = requestAnimationFrame(() => {
    pendingRefresh = null
    ScrollTrigger.refresh()
  })
}

/**
 * 用外层轨道测量滚动进度。视频由内层 sticky 定位，不在 SVG 上创建 pin 占位元素。
 * minScale 和 maxScale 依次为起点与终点，支持从大到小。
 */
export function useScrollAnimation(container, target, options = {}) {
  const mounted = ref(false)
  const settings = computed(() => ({
    enabled: unref(options.enabled) ?? true,
    start: unref(options.start) ?? 'top top',
    end: unref(options.end) ?? 'bottom bottom',
    scrub: unref(options.scrub) ?? true,
    pin: unref(options.pin) ?? false,
    pinSpacing: unref(options.pinSpacing) ?? true,
    from: unref(options.minScale) ?? 16,
    to: unref(options.maxScale) ?? 1,
    text: unref(options.text)
  }))
  let dispose
  function cleanup() {
    dispose?.()
    dispose = null
  }

  function init() {
    cleanup()
    const track = unref(container)
    const title = unref(target)
    const cfg = settings.value
    if (!mounted.value || !track || !title || !cfg.enabled) return

    const scroller = track.closest('[data-video-scroll]')
    const overlay = title.closest('.video-text-overlay')
    const measure = () => {
      if (!overlay || !title.getComputedTextLength) return
      // 按文字的实际字宽适配中英文与竖屏窄视口。
      title.style.fontSize = '100px'
      const length = title.getComputedTextLength()
      if (length) {
        const size = Math.min(
          (overlay.clientWidth * 0.86 * 100) / length,
          overlay.clientHeight * 0.24
        )
        title.style.fontSize = size + 'px'
      }
    }
    const progress = { value: 0 }
    const clamp = gsap.utils.clamp(0, 1)
    const draw = () => {
      const p = progress.value
      // 等比缩放使最后几个字清晰出现，短暂停留，再淡出遮罩。
      const t = clamp((p - 0.05) / 0.65)
      const scale = cfg.from * Math.pow(cfg.to / cfg.from, t)
      title.style.transform = 'scale(' + scale + ')'
      if (overlay) {
        overlay.style.opacity = String(Math.min(clamp(p / 0.42), clamp((1 - p) / 0.16)))
        overlay.style.setProperty('--text-light', String(0.4 * t * t))
      }
    }
    measure()
    draw()
    const animation = gsap.to(progress, {
      value: 1,
      ease: 'none',
      onUpdate: draw,
      scrollTrigger: {
        trigger: track,
        scroller: scroller || window,
        start: cfg.start,
        end: cfg.end,
        pin: cfg.pin,
        pinSpacing: cfg.pinSpacing,
        scrub: cfg.scrub,
        onRefresh: draw
      }
    })
    const observer = new ResizeObserver(() => {
      measure()
      scheduleRefresh()
    })
    observer.observe(track)
    observer.observe(scroller || track.closest('.home-container') || document.body)
    if (track.parentElement) observer.observe(track.parentElement)
    if (overlay) observer.observe(overlay)
    const refreshFonts = () => {
      measure()
      scheduleRefresh()
    }
    document.fonts?.addEventListener('loadingdone', refreshFonts)
    scheduleRefresh()
    dispose = () => {
      observer.disconnect()
      document.fonts?.removeEventListener('loadingdone', refreshFonts)
      animation.scrollTrigger?.kill()
      animation.kill()
      title.style.removeProperty('transform')
      title.style.removeProperty('font-size')
      overlay?.style.removeProperty('opacity')
      overlay?.style.removeProperty('--text-light')
    }
  }

  watch([mounted, () => unref(container), () => unref(target), settings], init, { flush: 'post' })
  onMounted(() => {
    mounted.value = true
  })
  onActivated(() => {
    mounted.value = true
  })
  onDeactivated(() => {
    mounted.value = false
    cleanup()
  })
  onBeforeUnmount(cleanup)
  return { init, cleanup, refresh: scheduleRefresh }
}
