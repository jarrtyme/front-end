<template>
  <div class="action-buttons">
    <span class="selection-count">已选 {{ selectedFiles.length }} 项</span>
    <div class="batch-actions-group">
    <el-button
      v-if="selectedFiles.length > 0"
      round
      :icon="Plus"
      @click="handleOpenBatchDescriptionDialog"
      :loading="batchAddingDescription"
    >
      添加描述
    </el-button>
    <el-button
      v-if="selectedFiles.length > 0"
      type="danger"
      round
      plain
      :icon="Delete"
      @click="handleBatchDelete"
      :loading="batchDeleting"
    >
      删除
    </el-button>
    <slot />
    </div>
  </div>
</template>

<script setup>
import { Plus, Delete } from '@element-plus/icons-vue'

defineProps({
  selectedFiles: {
    type: Array,
    default: () => []
  },
  batchDeleting: {
    type: Boolean,
    default: false
  },
  batchAddingDescription: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['batch-delete', 'open-batch-description-dialog'])

const handleBatchDelete = () => {
  emit('batch-delete')
}

const handleOpenBatchDescriptionDialog = () => {
  emit('open-batch-description-dialog')
}
</script>

<style lang="scss" scoped>
.action-buttons {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  background: #f1f6fd;
  border-radius: 14px;
  padding: 10px 14px;
  margin-bottom: 14px;
  .selection-count { font-size: 14px; font-weight: 600; color: #1d1d1f; }
  .batch-actions-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
  .el-button { margin: 0; min-height: 40px; }
}
</style>
