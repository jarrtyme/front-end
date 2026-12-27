<template>
  <ModernDialog
    :model-value="visible"
    :title="title"
    :confirm-text="confirmText"
    :confirm-loading="loading"
    width="560px"
    :close-on-click-modal="false"
    :before-close="beforeClose"
    @opened="focusLast"
    @confirm="handleConfirm"
    @close="handleClose"
    @update:model-value="handleUpdateVisible"
  >
    <p v-if="isBatch" class="batch-note">为选中的 {{ fileCount }} 个文件添加以下描述</p>
    <div
      v-for="(desc, index) in localDescriptions"
      :key="desc._id || index"
      class="description-item"
    >
      <el-input
        :ref="el => (inputs[index] = el)"
        v-model="desc.text"
        type="textarea"
        :autosize="{ minRows: 3, maxRows: 6 }"
        :placeholder="'输入第 ' + (index + 1) + ' 条描述'"
        :aria-label="'第 ' + (index + 1) + ' 条描述'"
        :disabled="loading"
        maxlength="500"
        show-word-limit
        @keydown.meta.enter.prevent="handleConfirm"
        @keydown.ctrl.enter.prevent="handleConfirm"
      />
      <el-button
        :icon="Delete"
        circle
        :aria-label="'删除第 ' + (index + 1) + ' 条描述'"
        :disabled="loading || (isBatch && localDescriptions.length === 1)"
        @click="handleRemoveItem(index)"
      />
    </div>
    <el-button :icon="Plus" :disabled="loading" @click="handleAddItem" class="add-description-btn">
      添加描述
    </el-button>
  </ModernDialog>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
import ModernDialog from '@/components/ModernDialog.vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '管理描述'
  },
  confirmText: {
    type: String,
    default: '保存'
  },
  loading: {
    type: Boolean,
    default: false
  },
  descriptions: {
    type: Array,
    default: () => []
  },
  isBatch: {
    type: Boolean,
    default: false
  },
  fileCount: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['confirm', 'close', 'update:model-value'])

const localDescriptions = ref([])

const inputs = []
let initial = ''
watch(
  () => props.visible,
  visible => {
    if (!visible) {
      localDescriptions.value = []
      inputs.length = 0
      return
    }
    localDescriptions.value = props.descriptions.map(desc => ({ ...desc, text: desc.text || '' }))
    if (!localDescriptions.value.length) localDescriptions.value.push({ text: '' })
    initial = JSON.stringify(localDescriptions.value)
  },
  { immediate: true }
)

function focusLast() {
  nextTick(() => {
    const input = inputs[localDescriptions.value.length - 1]
    input?.focus()
    input?.$el?.scrollIntoView({ block: 'nearest' })
  })
}

function handleAddItem() {
  localDescriptions.value.push({ text: '' })
  focusLast()
}

function handleRemoveItem(index) {
  localDescriptions.value.splice(index, 1)
  if (!localDescriptions.value.length) localDescriptions.value.push({ text: '' })
  focusLast()
}

function beforeClose(done) {
  if (JSON.stringify(localDescriptions.value) === initial) return done()
  ElMessageBox.confirm('未保存的描述将丢失。', '放弃修改？', {
    confirmButtonText: '放弃修改',
    cancelButtonText: '继续编辑',
    confirmButtonClass: 'el-button--danger',
    autofocus: false
  })
    .then(() => done())
    .catch(() => {})
}

function handleConfirm() {
  if (props.loading) return
  if (props.isBatch && !localDescriptions.value.some(desc => desc.text.trim())) {
    ElMessage.warning('至少需要输入一条描述')
    focusLast()
    return
  }
  emit('confirm', localDescriptions.value)
}

const handleClose = () => emit('close')
const handleUpdateVisible = value => emit('update:model-value', value)
</script>

<style scoped>
.batch-note {
  margin-bottom: 18px;
  font-size: 15px;
  color: #65656a;
}
.description-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}
.description-item .el-button {
  flex: none;
  width: 38px;
  height: 38px;
  padding: 0;
  background: #f5f5f7;
  color: #57575b;
  border: 0;
}
.description-item .el-button:hover:not(:disabled) {
  background: #ffebea;
  color: #be241e;
}
.add-description-btn {
  width: auto;
  min-height: 40px;
  padding: 0 18px;
  color: #0066cc;
  background: #eef5ff;
  border: 0;
  border-radius: 999px;
}
.add-description-btn:hover:not(:disabled) {
  background: #dfeeff;
}
</style>
