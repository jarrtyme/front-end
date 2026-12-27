<template>
  <el-select
    :model-value="modelValue"
    :aria-label="label"
    :placeholder="label"
    :loading="loading"
    :disabled="disabled"
    filterable
    class="media-group-select"
    @update:model-value="$emit('update:modelValue', $event)"
    @change="$emit('change', $event)"
  >
    <el-option v-if="!target" label="全部分组" value="all" />
    <el-option label="未分组" value="ungrouped" />
    <el-option v-for="group in groups" :key="group._id" :label="group.name" :value="group._id" />
  </el-select>
</template>

<script setup>
defineProps({
  modelValue: { type: String, default: 'all' },
  groups: { type: Array, default: () => [] },
  target: Boolean,
  loading: Boolean,
  disabled: Boolean,
  label: { type: String, default: '素材分组' }
})
defineEmits(['update:modelValue', 'change'])
</script>

<style scoped>
 .media-group-select { width: min(100%, 220px); min-width: 0; }
.media-group-select :deep(.el-select__wrapper) {
  border-radius: 12px;
  min-height: 44px;
  padding-inline: 13px 15px;
  box-shadow: inset 0 0 0 1px #d2d2d7;
}
.media-group-select :deep(.el-select__wrapper.is-focused) { box-shadow: inset 0 0 0 2px #0071e3; }
.media-group-select :deep(.el-select__selection) { min-width: 0; }
</style>
