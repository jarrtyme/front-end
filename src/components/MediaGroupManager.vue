<template>
  <ModernDialog
    :model-value="modelValue"
    title="管理素材分组"
    width="min(520px,94vw)"
    hide-footer
    :confirm-loading="busy"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <form class="group-create" @submit.prevent="create">
      <el-input v-model="name" maxlength="60" placeholder="输入新分组名称" aria-label="新分组名称" :disabled="busy" />
      <el-button type="primary" native-type="submit" :disabled="!name.trim()" :loading="busy">新建分组</el-button>
    </form>
    <el-empty v-if="!groups.length && !loading" :image-size="64" description="暂无分组" />
    <div v-loading="loading" class="group-list">
      <div v-for="group in groups" :key="group._id" class="group-row">
        <span :title="group.name">{{ group.name }}</span>
        <div class="group-actions">
          <el-button link type="primary" :disabled="busy" @click="rename(group)">重命名</el-button>
          <el-button link type="danger" :disabled="busy" @click="remove(group)">删除</el-button>
        </div>
      </div>
    </div>
    <p class="group-note">删除分组后，组内素材会回到未分组，原文件和引用不会删除。</p>
  </ModernDialog>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ModernDialog from '@/components/ModernDialog.vue'
import { createMediaGroup, renameMediaGroup, deleteMediaGroup } from '@/api/mediaGroups'

defineProps({ modelValue: Boolean, groups: { type: Array, default: () => [] }, loading: Boolean })
const emit = defineEmits(['update:modelValue', 'changed'])
const name = ref('')
const busy = ref(false)
async function run(request, kind) {
  if (busy.value) return
  busy.value = true
  try {
    const response = await request()
    if (response.code !== 200) throw new Error(response.message || '操作失败')
    if (kind === 'create') name.value = ''
    emit('changed', { kind, id: response.data._id })
    ElMessage.success('操作成功')
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    busy.value = false
  }
}
function create() {
  if (name.value.trim()) return run(() => createMediaGroup(name.value.trim()), 'create')
}
async function rename(group) {
  try {
    const { value } = await ElMessageBox.prompt('输入新的分组名称', '重命名分组', {
      inputValue: group.name, inputValidator: value => Boolean(value?.trim() && value.trim().length <= 60) || '请输入 1–60 字的名称',
      confirmButtonText: '保存', cancelButtonText: '取消'
    })
    await run(() => renameMediaGroup(group._id, value.trim()), 'rename')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}
async function remove(group) {
  try {
    await ElMessageBox.confirm('删除「' + group.name + '」后，组内文件回到未分组，文件不会被删除。', '删除分组', {
      confirmButtonText: '删除分组', cancelButtonText: '取消', type: 'warning'
    })
    await run(() => deleteMediaGroup(group._id), 'delete')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}
</script>

<style scoped>
.group-create, .group-row, .group-actions { display: flex; align-items: center; gap: 8px; }
.group-create { flex-wrap: wrap; margin-bottom: 14px; }
.group-create .el-input { flex: 1; min-width: min(100%, 150px); }
.group-list { max-height: 45dvh; overflow: auto; }
.group-row { justify-content: space-between; border-bottom: 1px solid var(--el-border-color-lighter); padding: 12px 0; }
.group-row > span { min-width: 0; overflow-wrap: anywhere; }
.group-actions { flex-shrink: 0; }
.group-actions .el-button { margin-left: 0; }
.group-note { color: var(--el-text-color-secondary); font-size: 13px; margin: 14px 0 0; }
</style>
