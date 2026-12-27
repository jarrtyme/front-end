<template>
  <el-dialog
    v-model="dialogVisible"
    :width="width"
    :close-on-click-modal="closeOnClickModal"
    :close-on-press-escape="closeOnPressEscape"
    :title="title"
    :before-close="handleBeforeClose"
    class="modern-dialog"
    @close="emit('close')"
  >
    <template v-if="subtitle" #header="{ titleId, titleClass }">
      <div class="header-subtitle">{{ subtitle }}</div>
      <h2 :id="titleId" :class="titleClass">{{ title }}</h2>
    </template>

    <!-- 内容区域 -->
    <div class="modern-dialog-body">
      <!-- 主内容区域（带圆角卡片样式） -->
      <div v-if="$slots.default" class="content-card">
        <slot></slot>
      </div>

      <!-- 底部图片展示区域 -->
      <div v-if="images && images.length > 0" class="images-section">
        <div
          v-for="(image, index) in images"
          :key="index"
          class="image-item"
          @click="handleImageClick(image, index)"
        >
          <el-image
            :src="image.url || image"
            fit="cover"
            class="image"
            :preview-src-list="imageList"
          >
            <template #error>
              <div class="image-error">加载失败</div>
            </template>
          </el-image>
        </div>
      </div>
    </div>

    <!-- Footer 插槽 -->
    <template v-if="!hideFooter" #footer>
      <div v-if="$slots.footer" class="footer-slot">
        <slot name="footer"></slot>
      </div>
      <div v-else class="footer-default">
        <el-button :disabled="confirmLoading" @click="requestClose">{{ cancelText }}</el-button>
        <el-button type="primary" :loading="confirmLoading" :disabled="confirmDisabled" @click="handleConfirm">
          {{ confirmText }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // 控制显示/隐藏
  modelValue: {
    type: Boolean,
    default: false
  },
  // 对话框宽度
  width: {
    type: [String, Number],
    default: '560px'
  },
  // 主标题
  title: {
    type: String,
    default: ''
  },
  // 副标题（小灰色文字）
  subtitle: {
    type: String,
    default: ''
  },
  // 底部图片列表
  images: {
    type: Array,
    default: () => []
  },
  // 是否点击遮罩层关闭
  closeOnClickModal: {
    type: Boolean,
    default: true
  },
  // 是否按 ESC 关闭
  closeOnPressEscape: {
    type: Boolean,
    default: true
  },
  // 关闭前的回调
  beforeClose: {
    type: Function,
    default: null
  },
  hideFooter: Boolean,
  cancelText: { type: String, default: '取消' },
  confirmDisabled: Boolean,
  // 确认按钮文本
  confirmText: {
    type: String,
    default: '确认'
  },
  // 确认按钮loading状态
  confirmLoading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'close', 'image-click', 'confirm'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val)
})

// 图片列表（用于预览）
const imageList = computed(() => {
  if (!props.images || props.images.length === 0) return []
  return props.images.map(img => (typeof img === 'string' ? img : img.url || img))
})

function handleBeforeClose(done) {
  if (props.confirmLoading) return
  if (props.beforeClose) props.beforeClose(done)
  else done()
}

function requestClose() {
  handleBeforeClose(() => {
    dialogVisible.value = false
  })
}

// 处理图片点击
const handleImageClick = (image, index) => {
  emit('image-click', image, index)
}

// 处理确认按钮点击
const handleConfirm = () => {
  if (!props.confirmLoading && !props.confirmDisabled) emit('confirm')
}
</script>

<style lang="scss" scoped>
.header-subtitle {
  font-size: 14px;
  color: #68686d;
  margin-bottom: 6px;
}
.modern-dialog-body {
  .content-card {
    min-width: 0;
  }
  .images-section {
    display: flex;
    gap: 16px;
    margin-top: 24px;

    .image-item {
      flex: 1;
      border-radius: 12px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.2s ease;

      &:hover {
        transform: scale(1.02);
      }

      .image {
        width: 100%;
        height: 200px;
        border-radius: 12px;
        overflow: hidden;

        :deep(.el-image__inner) {
          object-fit: cover;
        }
      }

      .image-error {
        width: 100%;
        height: 200px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #f5f5f5;
        color: #999;
        font-size: 14px;
      }
    }
  }
}
</style>
