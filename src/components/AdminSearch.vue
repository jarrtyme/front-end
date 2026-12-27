<template>
  <el-input
    v-model="value"
    :aria-label="placeholder"
    :placeholder="placeholder"
    :prefix-icon="Search"
    clearable
    @input="schedule"
    @keydown.enter.prevent="submit"
  />
</template>

<script setup>
import { onBeforeUnmount } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { debounce } from 'lodash-es'

defineProps({ placeholder: { type: String, required: true } })
const value = defineModel({ type: String, required: true })
const emit = defineEmits(['search'])
const schedule = debounce(() => emit('search'), 300)

function submit(event) {
  if (event.isComposing) return
  schedule.cancel()
  emit('search')
}

onBeforeUnmount(schedule.cancel)
</script>

<style scoped>
.el-input {
  width: min(100%, 300px);
}
</style>
