<template>
  <div class="filter-group">
    <el-radio-group :model-value="filterType" @change="handleFilterChange">
      <el-radio-button label="">全部</el-radio-button>
      <el-radio-button label="image">图片</el-radio-button>
      <el-radio-button label="video">视频</el-radio-button>
      <el-radio-button label="non-media">其他文件</el-radio-button>
    </el-radio-group>
    <AdminSearch
      :model-value="descriptionSearch"
      placeholder="搜索文件描述"
      @update:model-value="emit('input-change', $event)"
      @search="emit('search')"
    />
  </div>
</template>

<script setup>
import AdminSearch from '@/components/AdminSearch.vue'

defineProps({
  filterType: {
    type: String,
    default: ''
  },
  descriptionSearch: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['filter-change', 'search', 'input-change'])

const handleFilterChange = value => {
  emit('filter-change', value)
}

</script>

<style lang="scss" scoped>
.filter-group {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: min(100%, 380px);
  flex-wrap: wrap;
  gap: 12px;

  :deep(.el-radio-group) {
    flex: 1;
    min-width: min(100%, 260px);
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr);
    gap: 4px;
    padding: 4px;
    background: #f5f5f7;
    border-radius: 14px;
  }

  :deep(.el-radio-button .el-radio-button__inner) {
    width: 100%;
    padding: 0 2px;
    line-height: 36px;
    border: 0;
    border-radius: 12px;
    box-shadow: none !important;
    background: transparent;
  }

  :deep(.el-radio-button.is-active .el-radio-button__inner) {
    background: white;
    box-shadow: 0 1px 4px rgb(0 0 0 / 10%) !important;
    color: #1d1d1f;
    font-weight: 600;
  }

  :deep(.el-radio-button:focus-within .el-radio-button__inner) {
    outline: 2px solid var(--el-color-primary);
    outline-offset: 2px;
  }
}
</style>
