<template>
  <ModernDialog
    :model-value="modelValue"
    title="素材分组"
    width="min(520px,94vw)"
    :close-on-click-modal="false"
    :confirm-loading="busy"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <form class="group-create" @submit.prevent="create">
      <label for="new-group-name">新建分组</label>
      <div class="create-row">
        <el-input
          id="new-group-name"
          v-model="name"
          maxlength="60"
          placeholder="输入分组名称"
          :disabled="busy"
          autocomplete="off"
        />
        <el-button type="primary" round native-type="submit" :disabled="!name.trim() || busy" :loading="creating">创建</el-button>
      </div>
    </form>

    <div class="group-list-heading">
      <h3>我的分组</h3>
      <span>{{ groups.length }} 个</span>
    </div>
    <div v-loading="loading" class="group-list">
      <div v-if="!groups.length && !loading" class="group-empty">
        <el-icon :size="30"><FolderOpened /></el-icon>
        <strong>还没有分组</strong>
        <span>创建分组后，即可归类素材。</span>
      </div>
      <div v-for="group in groups" :key="group._id" class="group-row">
        <div class="folder-icon"><el-icon :size="20"><Folder /></el-icon></div>
        <span class="group-name" :title="group.name">{{ group.name }}</span>
        <el-dropdown trigger="click" :disabled="busy" @command="command => handleCommand(command, group)">
          <button type="button" class="group-more" :aria-label="'管理分组 ' + group.name" :disabled="busy">
            <el-icon :size="19"><MoreFilled /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="rename" :icon="Edit">重命名</el-dropdown-item>
              <el-dropdown-item command="delete" :icon="Delete" divided class="group-delete-option">删除分组</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
    <template #footer>
      <el-button type="primary" :disabled="busy" @click="$emit('update:modelValue', false)">完成</el-button>
    </template>
  </ModernDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Folder, FolderOpened, MoreFilled, Edit, Delete } from '@element-plus/icons-vue'
import ModernDialog from '@/components/ModernDialog.vue'
import { createMediaGroup, renameMediaGroup, deleteMediaGroup } from '@/api/mediaGroups'

const props = defineProps({ modelValue: Boolean, groups: { type: Array, default: () => [] }, loading: Boolean })
const emit = defineEmits(['update:modelValue', 'changed'])
const name = ref('')
const busy = ref(false)
const creating = ref(false)
watch(() => props.modelValue, visible => { if (!visible) name.value = '' })

async function run(request, kind) {
  if (busy.value) return
  busy.value = true
  creating.value = kind === 'create'
  try {
    const response = await request()
    if (response.code !== 200) throw new Error(response.message || '操作失败')
    if (kind === 'create') name.value = ''
    emit('changed', { kind, id: response.data._id })
    ElMessage.success({ create: '已创建分组', rename: '已重命名', delete: '已删除分组' }[kind])
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    busy.value = false
    creating.value = false
  }
}

function create() {
  if (name.value.trim()) return run(() => createMediaGroup(name.value.trim()), 'create')
}

function handleCommand(command, group) {
  if (command === 'rename') rename(group)
  if (command === 'delete') remove(group)
}

async function rename(group) {
  try {
    const { value } = await ElMessageBox.prompt('为分组输入新名称。', '重命名分组', {
      inputValue: group.name,
      inputValidator: value => Boolean(value?.trim() && value.trim().length <= 60) || '请输入 1–60 字的名称',
      confirmButtonText: '保存',
      cancelButtonText: '取消',
      closeOnClickModal: false
    })
    if (value.trim() !== group.name) await run(() => renameMediaGroup(group._id, value.trim()), 'rename')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

async function remove(group) {
  try {
    await ElMessageBox.confirm('删除「' + group.name + '」后，组内素材会回到未分组，原文件不会被删除。', '删除分组？', {
      confirmButtonText: '删除分组',
      cancelButtonText: '取消',
      confirmButtonClass: 'el-button--danger',
      autofocus: false,
      closeOnClickModal: false
    })
    await run(() => deleteMediaGroup(group._id), 'delete')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}
</script>

<style scoped>
.group-create {
  display: grid;
  gap: 10px;
  padding: 16px;
  background: #f5f5f7;
  border-radius: 18px;
}
.group-create label { font-size: 14px; font-weight: 600; color: #1d1d1f; }
.create-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
}
.create-row .el-input { flex: 1 1 130px; min-width: 0; }
.create-row .el-button { min-height: 44px; flex: 0 0 auto; margin: 0; padding-inline: 22px; }
.group-list-heading { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin: 24px 0 8px; }
.group-list-heading h3 { margin: 0; font-size: 16px; color: #1d1d1f; font-weight: 600; }
.group-list-heading > span { font-size: 13px; color: #6e6e73; }
.group-list { min-height: 72px; }
.group-row {
  display: flex;
  gap: 12px;
  align-items: center;
  min-width: 0;
  padding: 10px 0;
  border-bottom: 1px solid #e9e9ed;
}
.group-row:last-child { border-bottom: 0; }
.folder-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  background: #eef5ff;
  color: #0066cc;
  border-radius: 12px;
}
.group-name { min-width: 0; flex: 1; overflow-wrap: anywhere; color: #1d1d1f; font-weight: 500; font-size: 15px; }
.group-more {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  color: #55555b;
  background: transparent;
}
.group-more:hover { background: #f5f5f7; }
.group-more:focus-visible { outline: 2px solid #0071e3; outline-offset: 2px; }
.group-more:disabled { cursor: not-allowed; color: #a1a1a6; }
.group-empty {
  display: grid;
  place-items: center;
  gap: 6px;
  padding: 26px 8px 12px;
  color: #6e6e73;
  text-align: center;
  font-size: 13px;
}
.group-empty strong { color: #1d1d1f; font-size: 15px; font-weight: 600; }
:global(.group-delete-option) { color: #bf241c; }
</style>
