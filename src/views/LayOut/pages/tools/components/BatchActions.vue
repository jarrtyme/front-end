<template>
  <div class="action-buttons">
    <el-button
      v-if="selectedFiles.length > 0"
      type="primary"
      :icon="Plus"
      @click="handleOpenBatchDescriptionDialog"
      :loading="batchAddingDescription"
    >
      批量添加描述 ({{ selectedFiles.length }})
    </el-button>
    <el-button
      v-if="selectedFiles.length > 0"
      type="danger"
      :icon="Delete"
      @click="handleBatchDelete"
      :loading="batchDeleting"
    >
      批量删除 ({{ selectedFiles.length }})
    </el-button>
    <slot />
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
  gap: 12px;
  flex-wrap: wrap;
  .el-button { margin-left: 0; }
}
</style>
