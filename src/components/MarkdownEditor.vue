<template>
  <div ref="containerRef" class="markdown-editor-container">
    <!-- 工具栏 -->
    <div v-if="editable" class="editor-toolbar">
      <div class="toolbar-left">
        <el-button-group>
          <el-button
            size="small"
            @click="toggleViewMode('edit')"
            :type="viewMode === 'edit' ? 'primary' : ''"
          >
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button
            size="small"
            @click="toggleViewMode('preview')"
            :type="viewMode === 'preview' ? 'primary' : ''"
          >
            <el-icon><View /></el-icon>
            预览
          </el-button>
          <el-button
            size="small"
            @click="toggleViewMode('split')"
            :type="viewMode === 'split' ? 'primary' : ''"
          >
            <el-icon><DocumentCopy /></el-icon>
            分屏
          </el-button>
        </el-button-group>
      </div>
      <div class="toolbar-right">
        <el-button size="small" @click="handleSave" :loading="saving" :disabled="!hasChanges">
          <el-icon><Check /></el-icon>
          保存
        </el-button>
        <el-button size="small" @click="handleCancel" :disabled="!hasChanges">
          <el-icon><Close /></el-icon>
          取消
        </el-button>
      </div>
    </div>

    <!-- 编辑器内容区域 -->
    <div class="editor-content" :class="{ 'has-toolbar': editable }">
      <!-- 编辑模式 -->
      <div
        v-if="viewMode === 'edit' || viewMode === 'split'"
        class="editor-panel"
        :class="{ 'split-mode': viewMode === 'split' }"
      >
        <textarea
          ref="textareaRef"
          v-model="markdownContent"
          class="markdown-textarea"
          :placeholder="placeholder"
          @input="handleContentChange"
        ></textarea>
      </div>

      <!-- 预览模式 -->
      <div
        v-if="viewMode === 'preview' || viewMode === 'split'"
        class="preview-panel"
        :class="{ 'split-mode': viewMode === 'split' }"
      >
        <div v-if="loading" class="loading-wrapper">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>加载中...</span>
        </div>
        <div v-else-if="error" class="error-wrapper">
          <el-icon><WarningFilled /></el-icon>
          <span>{{ error }}</span>
        </div>
        <div v-else ref="markdownRef" class="markdown-content" v-html="renderedMarkdown"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Edit,
  View,
  DocumentCopy,
  Check,
  Close,
  Loading,
  WarningFilled
} from '@element-plus/icons-vue'
import { saveFileContent } from '@/api/upload'

const props = defineProps({
  // Markdown 文件 URL
  src: {
    type: String,
    required: true
  },
  // 是否可编辑
  editable: {
    type: Boolean,
    default: true
  },
  // 自定义高度
  height: {
    type: String,
    default: '600px'
  },
  // 占位符
  placeholder: {
    type: String,
    default: '请输入 Markdown 内容...'
  },
  // 初始视图模式：'edit' | 'preview' | 'split'
  initialViewMode: {
    type: String,
    default: 'split',
    validator: value => ['edit', 'preview', 'split'].includes(value)
  }
})

const emit = defineEmits(['save', 'cancel', 'change'])

const containerRef = ref(null)
const textareaRef = ref(null)
const markdownRef = ref(null)
const markdownContent = ref('')
const originalContent = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const viewMode = ref(props.initialViewMode)
const hasChanges = ref(false)

// 配置 marked
marked.setOptions({
  breaks: true,
  gfm: true,
  highlight: function (code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value
      } catch (err) {
        console.warn('Highlight error:', err)
        return hljs.highlightAuto(code).value
      }
    }
    return hljs.highlightAuto(code).value
  }
})

// 渲染 Markdown
const renderedMarkdown = computed(() => {
  if (!markdownContent.value) return ''
  try {
    return DOMPurify.sanitize(marked.parse(markdownContent.value))
  } catch (err) {
    console.error('Markdown parse error:', err)
    return `<pre>${err.message}</pre>`
  }
})

// 切换视图模式
const toggleViewMode = mode => {
  viewMode.value = mode
  if (mode === 'edit' && textareaRef.value) {
    nextTick(() => {
      textareaRef.value?.focus()
    })
  }
}

// 内容变化处理
const handleContentChange = () => {
  hasChanges.value = markdownContent.value !== originalContent.value
  emit('change', markdownContent.value, hasChanges.value)
}

// 加载 Markdown 文件
const loadMarkdown = async () => {
  if (!props.src) {
    error.value = '未提供 Markdown 文件地址'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await fetch(props.src)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const text = await response.text()
    markdownContent.value = text
    originalContent.value = text
    hasChanges.value = false
  } catch (err) {
    console.error('Failed to load markdown:', err)
    error.value = err.message || '加载 Markdown 文件失败'
  } finally {
    loading.value = false
  }
}

// 保存文件
const handleSave = async () => {
  if (!hasChanges.value) {
    ElMessage.info('没有需要保存的更改')
    return
  }

  saving.value = true
  try {
    // 从 src URL 中提取文件路径
    const filePath = extractFilePathFromUrl(props.src)
    if (!filePath) {
      throw new Error('无法从 URL 中提取文件路径')
    }

    // 调用保存 API
    const response = await saveFileContent(filePath, markdownContent.value)
    if (response.code === 200) {
      originalContent.value = markdownContent.value
      hasChanges.value = false
      ElMessage.success('保存成功')
      emit('save', markdownContent.value)
    } else {
      throw new Error(response.message || '保存失败')
    }
  } catch (err) {
    console.error('Failed to save markdown:', err)
    ElMessage.error(err.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// 取消编辑
const handleCancel = () => {
  if (hasChanges.value) {
    ElMessageBox.confirm('确定要取消编辑吗？未保存的更改将丢失。', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(() => {
        markdownContent.value = originalContent.value
        hasChanges.value = false
        emit('cancel')
      })
      .catch(() => {
        // 用户取消
      })
  } else {
    emit('cancel')
  }
}

// 从 URL 中提取文件路径
const extractFilePathFromUrl = url => {
  if (!url) return null
  try {
    // 移除协议和域名部分
    let path = url
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const urlObj = new URL(url)
      path = urlObj.pathname
    }
    // 移除 /api 前缀（如果存在）
    if (path.startsWith('/api')) {
      path = path.substring(4)
    }
    return path
  } catch (err) {
    console.error('Failed to extract file path:', err)
    return null
  }
}

// 监听 src 变化
watch(
  () => props.src,
  () => {
    loadMarkdown()
  },
  { immediate: true }
)

// 组件挂载时加载
onMounted(() => {
  loadMarkdown()
})

// 暴露方法
defineExpose({
  reload: loadMarkdown,
  save: handleSave,
  cancel: handleCancel,
  content: markdownContent,
  hasChanges: computed(() => hasChanges.value)
})
</script>

<style lang="scss" scoped>
.markdown-editor-container {
  width: 100%;
  height: v-bind(height);
  display: flex;
  flex-direction: column;
  background-color: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
  overflow: hidden;

  .editor-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: rgba(255, 255, 255, 0.05);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);

    .toolbar-left,
    .toolbar-right {
      display: flex;
      gap: 8px;
    }
  }

  .editor-content {
    flex: 1;
    display: flex;
    overflow: hidden;

    &.has-toolbar {
      height: calc(100% - 49px);
    }

    .editor-panel,
    .preview-panel {
      flex: 1;
      overflow: auto;
      padding: 16px;

      &.split-mode {
        flex: 0 0 50%;
        border-right: 1px solid rgba(255, 255, 255, 0.1);
      }
    }

    .markdown-textarea {
      width: 100%;
      height: 100%;
      min-height: 100%;
      padding: 16px;
      border: none;
      background-color: transparent;
      color: var(--el-text-color-primary);
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace;
      font-size: 14px;
      line-height: 1.6;
      resize: none;
      outline: none;

      &::placeholder {
        color: var(--el-text-color-placeholder);
      }
    }

    .preview-panel {
      .loading-wrapper,
      .error-wrapper {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 40px;
        color: var(--el-text-color-secondary);
        font-size: 14px;

        .el-icon {
          font-size: 20px;
        }
      }

      .error-wrapper {
        color: var(--el-color-error);
      }

      .markdown-content {
        width: 100%;
        color: var(--el-text-color-primary);
        line-height: 1.6;
        font-size: 16px;

        // Markdown 样式（与 MarkdownPreview 组件保持一致）
        :deep(h1),
        :deep(h2),
        :deep(h3),
        :deep(h4),
        :deep(h5),
        :deep(h6) {
          margin-top: 24px;
          margin-bottom: 16px;
          font-weight: 600;
          line-height: 1.25;
          color: var(--el-text-color-primary);
        }

        :deep(h1) {
          font-size: 2em;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding-bottom: 8px;
        }

        :deep(h2) {
          font-size: 1.5em;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding-bottom: 8px;
        }

        :deep(p) {
          margin: 0 0 16px 0;
        }

        :deep(ul),
        :deep(ol) {
          margin: 0 0 16px 0;
          padding-left: 30px;
        }

        :deep(li) {
          margin: 4px 0;
        }

        :deep(a) {
          color: var(--el-color-primary);
          text-decoration: none;
          transition: color 0.3s ease;

          &:hover {
            color: var(--el-color-primary-light-3);
            text-decoration: underline;
          }
        }

        :deep(pre) {
          background-color: #0d1117;
          border-radius: 8px;
          padding: 16px;
          overflow-x: auto;
          margin: 16px 0;
          border: 1px solid rgba(255, 255, 255, 0.1);

          code {
            background-color: transparent;
            padding: 0;
            border-radius: 0;
            font-size: 14px;
            line-height: 1.5;
            color: #c9d1d9;
          }
        }

        :deep(code) {
          background-color: rgba(255, 255, 255, 0.1);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.9em;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace;
          color: #e06c75;
        }

        :deep(blockquote) {
          border-left: 4px solid var(--el-color-primary);
          padding-left: 16px;
          margin: 16px 0;
          color: var(--el-text-color-secondary);
          font-style: italic;
          background-color: rgba(255, 255, 255, 0.03);
          padding: 12px 16px;
          border-radius: 4px;
        }

        :deep(table) {
          width: 100%;
          border-collapse: collapse;
          margin: 16px 0;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          overflow: hidden;
        }

        :deep(th),
        :deep(td) {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        :deep(th) {
          background-color: rgba(255, 255, 255, 0.05);
          font-weight: 600;
        }

        :deep(tr:last-child td) {
          border-bottom: none;
        }

        :deep(hr) {
          border: none;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          margin: 24px 0;
        }

        :deep(img) {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 16px 0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
      }
    }
  }
}

// 滚动条样式
.markdown-editor-container ::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.markdown-editor-container ::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
}

.markdown-editor-container ::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;

  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
}
</style>
