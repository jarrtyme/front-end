<template>
  <el-footer>
    <div class="footer-content">
      <div v-if="richHtml" v-html="richHtml"></div>
        <template v-else>
        <h3 v-for="(line, index) in footerLines.slice(0, -1)" :key="index">
        {{ line }}
      </h3>
      <p v-if="footerLines.length > 0" class="footer-last-line">
        {{ footerLines[footerLines.length - 1] }}
      </p>
        </template>
    </div>
  </el-footer>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  richHtml: String,
  items: {
    type: Array,
    default: () => []
  },
  link: {
    type: String,
    default: ''
  }
})

const DEFAULT_LINES = [
  '风格，是最后的避难所',
  '记录属于你的审美轨迹',
  '为每一个平凡的日子，披上战袍',
  '你的日常，值得被郑重对待'
]
const DEFAULT_SIGNATURE = '© 2024 OOTD Rebellion. Your Style, Your Echo.'

const extractDescriptions = item => {
  if (!item) return []
  const list = Array.isArray(item.descriptions) ? item.descriptions : item.des || []
  return list.map(desc => (typeof desc === 'string' ? desc : desc?.text)).filter(Boolean)
}

const footerLines = computed(() => {
  const firstItem = props.items?.[0]
  const descriptions = extractDescriptions(firstItem)
  if (descriptions.length > 0) {
    return descriptions
  }
  const fallbackName = firstItem?.name || firstItem?.media?.filename
  return fallbackName ? [fallbackName] : DEFAULT_LINES
})

const footerSignature = computed(() => props.items?.[0]?.media?.filename || DEFAULT_SIGNATURE)
// 统一使用 link 字段
const displayLink = computed(() => {
  return props.link && typeof props.link === 'string' && props.link.trim() ? props.link.trim() : ''
})
const displayLinkText = computed(() => props.items?.[0]?.media?.filename || '了解更多')
</script>

<style lang="scss" scoped>
.footer-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.footer-content h3 {
  font-weight: 600;
  color: #333;
  margin: 0;
}

.footer-content .footer-last-line {
  margin: 0;
  color: #666;
}

.footer-content h5 {
  color: #666;
}

.footer-link {
  margin-top: 8px;
}
</style>
