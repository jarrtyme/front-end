<template>
  <div class="file-manager-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <div class="page-heading">
            <h2>我的素材</h2>
            <span>{{ pagination.total }} 个素材</span>
          </div>
          <el-button round :loading="loading" :icon="Refresh" @click="loadFileList">刷新</el-button>
        </div>
      </template>

      <div class="upload-strip">
        <div class="upload-settings">
          <div class="upload-target">
            <label>上传到</label>
            <MediaGroupSelect v-model="uploadGroup" :groups="groups" target :loading="groupLoading" label="上传目标分组" />
          </div>
          <p class="upload-hint">单个文件最大 100 MB，单次最多 200 个</p>
        </div>
        <FileUpload
          ref="fileUploadRef"
          class="upload-control"
          :group-id="uploadGroup"
          file-type="all"
          :max-size="100"
          :max-count="200"
          :multiple="true"
          :drag="false"
          :show-tip="false"
          button-text="上传素材"
          @success="handleFileSuccess"
        />
      </div>

      <div class="library-toolbar">
        <div class="group-toolbar">
          <MediaGroupSelect v-model="groupFilter" :groups="groups" :loading="groupLoading" @change="changeGroup" />
          <el-button round :icon="Folder" @click="openGroupManager">管理分组</el-button>
        </div>
        <FileFilter
          :filter-type="filterType"
          :description-search="descriptionSearch"
          @filter-change="handleFilterChange"
          @search="reloadFromStart"
          @input-change="descriptionSearch = $event"
        />
      </div>

      <BatchActions
        v-if="selectedFiles.length"
        :selected-files="selectedFiles"
        :batch-deleting="batchDeleting"
        :batch-adding-description="batchDescriptionLoading"
        @batch-delete="handleBatchDelete"
        @open-batch-description-dialog="handleOpenBatchDescriptionDialog"
      >
        <el-button type="primary" round @click="openMove(selectedFiles)">移动分组</el-button>
      </BatchActions>

      <FileListTable
        :file-list="fileList"
        :loading="loading"
        :pagination="pagination"
        :groups="groups"
        @move="openMove([$event])"
        @selection-change="handleSelectionChange"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
        @video-preview="handleVideoPreview"
        @download="handleDownload"
        @delete="handleDelete"
        @open-description-dialog="handleOpenDescriptionDialog"
        @edit-markdown="handleEditMarkdown"
      />
    </el-card>

    <MediaGroupManager v-model="groupManagerVisible" :groups="groups" :loading="groupLoading" @changed="groupChanged" />
    <ModernDialog
      v-model="moveVisible"
      title="移动素材"
      width="min(440px,94vw)"
      :close-on-click-modal="false"
      :confirm-loading="moving"
      :confirm-disabled="groupLoading || !movePaths.length"
      confirm-text="移至分组"
      @confirm="confirmMove"
    >
      <div class="move-summary">
        <div class="move-icon"><el-icon :size="22"><Folder /></el-icon></div>
        <div><strong>已选择 {{ movePaths.length }} 个素材</strong><span>移动后原文件及引用保持不变。</span></div>
      </div>
      <div class="move-target">
        <label>目标分组</label>
        <MediaGroupSelect v-model="moveTarget" :groups="groups" target :loading="groupLoading" :disabled="moving" label="目标分组" />
      </div>
    </ModernDialog>

    <!-- 管理描述对话框 -->
    <DescriptionDialog
      v-model="descriptionDialogVisible"
      title="管理描述"
      :loading="descriptionLoading"
      :descriptions="editingDescriptions"
      :is-batch="false"
      @confirm="confirmSaveDescriptions"
      @close="handleDescriptionDialogClose"
    />

    <!-- 视频预览对话框 -->
    <VideoPreviewDialog
      v-model="videoPreviewVisible"
      :title="videoPreviewTitle"
      :video-url="videoPreviewUrl"
      @close="handleVideoPreviewClose"
    />

    <!-- 批量添加描述对话框 -->
    <DescriptionDialog
      v-model="batchDescriptionDialogVisible"
      title="批量添加描述"
      :loading="batchDescriptionLoading"
      :descriptions="batchDescriptions"
      :is-batch="true"
      :file-count="selectedFiles.length"
      @confirm="confirmBatchAddDescription"
      @close="handleBatchDescriptionDialogClose"
    />

    <!-- Markdown 编辑对话框 -->
    <ModernDialog
      v-model="markdownEditorVisible"
      title="编辑 Markdown 文件"
      width="min(1120px,94vw)"
      hide-footer
      :before-close="closeMarkdown"
      :confirm-loading="markdownEditor?.saving"
      :close-on-click-modal="false"
      @close="handleMarkdownEditorClose"
    >
      <MarkdownEditor
        ref="markdownEditor"
        v-if="markdownEditorVisible && currentMarkdownFile"
        :src="getMarkdownFileUrl(currentMarkdownFile)"
        :editable="true"
        height="min(65dvh, 720px)"
        initial-view-mode="split"
        @save="handleMarkdownSave"
        @cancel="handleMarkdownEditorClose"
      />
    </ModernDialog>
  </div>
</template>

<script setup>
import MediaGroupSelect from '@/components/MediaGroupSelect.vue'
import MediaGroupManager from '@/components/MediaGroupManager.vue'
import { useMediaGroups } from '@/composables/useMediaGroups'
import { moveMediaGroup } from '@/api/mediaGroups'
import { useListLoader } from '@/composables/useListLoader'
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Folder } from '@element-plus/icons-vue'
import { getFileList, deleteFile, deleteFiles } from '@/api/upload'
import {
  createMedia,
  deleteMedia,
  deleteMedias,
  saveDescriptions,
  batchCreateMedia
} from '@/api/media'
import FileUpload from '@/components/FileUpload.vue'
import FileFilter from './components/FileFilter.vue'
import BatchActions from './components/BatchActions.vue'
import FileListTable from './components/FileListTable.vue'
import { getFileTypeFromName, FILE_TYPES } from '@/config/fileType'
import DescriptionDialog from './components/DescriptionDialog.vue'
import VideoPreviewDialog from './components/VideoPreviewDialog.vue'
import MarkdownEditor from '@/components/MarkdownEditor.vue'
import ModernDialog from '@/components/ModernDialog.vue'
import logger from '@/utils/logger'

defineOptions({
  name: 'FileManager'
})

const fileUploadRef = ref(null)
const loading = ref(false)

// 文件列表
const fileList = ref([])
// 筛选类型
const filterType = ref('')
const { groups, groupLoading, loadGroups } = useMediaGroups()
const groupFilter = ref('all')
const uploadGroup = ref('ungrouped')
const groupManagerVisible = ref(false)
const moveVisible = ref(false)
const movePaths = ref([])
const moveTarget = ref('ungrouped')
const moving = ref(false)

function changeGroup(value) {
  uploadGroup.value = value === 'all' ? 'ungrouped' : value
  reloadFromStart()
}
function openGroupManager() {
  groupManagerVisible.value = true
  loadGroups()
}
async function groupChanged({ kind, id }) {
  await loadGroups()
  if (kind === 'delete') {
    if (groupFilter.value === id) groupFilter.value = 'all'
    if (uploadGroup.value === id) uploadGroup.value = 'ungrouped'
  } else if (kind === 'create') {
    groupFilter.value = id
    uploadGroup.value = id
  }
  reloadFromStart()
}
function openMove(files) {
  movePaths.value = files.map(file => file.path)
  moveTarget.value = files[0]?.groupId || 'ungrouped'
  moveVisible.value = true
  loadGroups()
}
async function confirmMove() {
  if (moving.value || !movePaths.value.length) return
  moving.value = true
  try {
    const response = await moveMediaGroup(movePaths.value, moveTarget.value === 'ungrouped' ? null : moveTarget.value)
    if (response.code !== 200) throw new Error(response.message || '移动失败')
    ElMessage.success('已移动 ' + response.data.count + ' 个素材')
    moveVisible.value = false
    await reloadFromStart()
  } catch (error) {
    ElMessage.error(error.message || '移动失败')
  } finally {
    moving.value = false
  }
}
// 描述搜索关键字
const descriptionSearch = ref('')
// 选中的文件
const selectedFiles = ref([])
// 批量删除中
const batchDeleting = ref(false)
// 分页相关
const pagination = ref({
  page: 1,
  limit: 10,
  total: 0,
  pages: 0
})

// 描述相关
const descriptionDialogVisible = ref(false)
const descriptionLoading = ref(false)
const currentFile = ref(null)
const editingDescriptions = ref([])

// 视频预览相关
const videoPreviewVisible = ref(false)
const videoPreviewUrl = ref('')
const videoPreviewTitle = ref('')

// 批量添加描述相关
const batchDescriptionDialogVisible = ref(false)
const batchDescriptionLoading = ref(false)
const batchDescriptions = ref([{ text: '' }])

// Markdown 编辑相关
const markdownEditorVisible = ref(false)
const currentMarkdownFile = ref(null)

// 加载文件列表
const loadFileList = useListLoader(loading, () => getFileList({
  page: pagination.value.page,
  limit: pagination.value.limit,
  fileType: filterType.value || undefined,
  groupId: groupFilter.value,
  description: descriptionSearch.value.trim() || undefined
}), data => {
  fileList.value = data.list.map(file => ({
    name: file.filename || file.originalName,
    size: file.size || 0,
    url: file.url || file.path,
    path: file.path,
    uploadTime: file.uploadTime || file.createdAt || file.lastModified,
    fileType: file.fileType || getFileTypeFromName(file.filename || file.originalName),
    mimetype: file.mimetype,
    mediaId: file.mediaId || null,
    groupId: file.groupId || null,
    isAddedToLibrary: file.isAddedToLibrary !== undefined ? file.isAddedToLibrary : false,
    descriptions: file.descriptions || []
  }))
  pagination.value.total = data.total
  pagination.value.pages = data.pages
})

function reloadFromStart() {
  pagination.value.page = 1
  selectedFiles.value = []
  return loadFileList()
}

function handleFilterChange(value) {
  filterType.value = value
  reloadFromStart()
}

// 分页变化处理
const handlePageChange = page => {
  pagination.value.page = page
  selectedFiles.value = []
  loadFileList()
}

// 每页数量变化处理
const handleSizeChange = size => {
  pagination.value.limit = size
  reloadFromStart()
}

// 选择变化处理
const handleSelectionChange = selection => {
  selectedFiles.value = selection
}

// 初始化加载
onMounted(() => {
  loadGroups()
  loadFileList()
})

// 文件上传成功
const handleFileSuccess = async (response, file) => {
  try {
    // 检查 response 是否存在
    if (!response) {
      ElMessage.error('上传失败：服务器未返回响应')
      return
    }

    // 检查 response 格式
    if (response && typeof response === 'object') {
      // 检查是否有 code 属性
      if (response.code === 200) {
        // 多文件上传时，file 可能是数组，response.message 会包含文件数量
        const fileCount = Array.isArray(file) ? file.length : 1
        const message =
          response.message || (fileCount > 1 ? `成功上传 ${fileCount} 个文件!` : '文件上传成功!')
        ElMessage.success(message)

        // 若上传到其他分组，显示刚上传的素材所在分组。
        const actualGroup = (response.data?.files?.[0] || response.data)?.groupId || 'ungrouped'
        if (groupFilter.value !== 'all' && groupFilter.value !== actualGroup) groupFilter.value = actualGroup
        await reloadFromStart()

        // 清空上传组件的文件列表，避免达到限制后无法继续上传
        if (fileUploadRef.value && fileUploadRef.value.clearFiles) {
          fileUploadRef.value.clearFiles()
        }
      } else {
        // 处理错误响应
        const errorMessage = response?.message || response?.error || '上传失败'
        ElMessage.error(errorMessage)
      }
    } else {
      // response 格式不正确
      ElMessage.error('上传失败：响应格式不正确')
    }
  } catch (error) {
    logger.error('处理上传结果时发生错误:', error)
    ElMessage.error('处理上传结果时发生错误: ' + (error.message || '未知错误'))
  }
}

// 获取媒体库描述
const getMediaDescriptions = row => {
  return row.descriptions || []
}

function mediaData(file, descriptions) {
  return {
    type: file.fileType || FILE_TYPES.OTHER,
    url: file.path || file.url,
    filename: file.name,
    size: file.size || 0,
    mimetype: file.mimetype || '',
    descriptions
  }
}

// 打开描述管理对话框
const handleOpenDescriptionDialog = row => {
  // 添加空值检查
  if (!row) {
    ElMessage.warning('文件信息不存在')
    return
  }
  currentFile.value = row
  const descriptions = getMediaDescriptions(row)
  editingDescriptions.value = descriptions.map(desc => ({
    // 确保 _id 被正确转换为字符串（如果存在）
    _id: desc._id ? (typeof desc._id === 'string' ? desc._id : String(desc._id)) : null,
    text: desc.text || '',
    createdAt: desc.createdAt
  }))
  descriptionDialogVisible.value = true
}

// 关闭描述对话框
const handleDescriptionDialogClose = () => {
  descriptionDialogVisible.value = false
  editingDescriptions.value = []
  currentFile.value = null
}

// 确认保存描述
const confirmSaveDescriptions = async descriptions => {
  // 添加空值检查
  if (!currentFile.value) {
    ElMessage.error('文件信息不存在，无法保存描述')
    return
  }

  // 从事件参数获取描述数据，过滤空描述并统一处理 ID 格式
  const validDescriptions = descriptions
    .filter(desc => desc.text && desc.text.trim())
    .map(desc => ({
      // 确保 _id 被正确转换为字符串（如果存在）
      _id: desc._id ? (typeof desc._id === 'string' ? desc._id : String(desc._id)) : null,
      text: desc.text.trim()
    }))

  descriptionLoading.value = true
  try {
    // 检查是否有变化
    const originalDescriptions = getMediaDescriptions(currentFile.value) || []
    const originalDescMap = new Map(
      originalDescriptions.map(desc => {
        const id = desc._id ? (typeof desc._id === 'string' ? desc._id : String(desc._id)) : null
        return [id, desc]
      })
    )

    // 检查是否有变化
    let hasChanges = false
    if (validDescriptions.length !== originalDescriptions.length) {
      hasChanges = true
    } else {
      for (const desc of validDescriptions) {
        const id = desc._id || null
        const original = id ? originalDescMap.get(id) : null
        if (!original || original.text !== desc.text) {
          hasChanges = true
          break
        }
      }
    }

    if (!hasChanges) {
      ElMessage.info('描述未发生变化')
      handleDescriptionDialogClose()
      return
    }

    // 使用统一的保存接口，一次性处理所有变更
    const file = currentFile.value
    const response = file.mediaId
      ? await saveDescriptions(file.mediaId, validDescriptions)
      : await createMedia(mediaData(file, validDescriptions.map(desc => desc.text)))

    if (response.code === 200) {
      ElMessage.success('描述保存成功!')
      handleDescriptionDialogClose()
      await loadFileList()
    } else {
      ElMessage.error(response.message || '保存描述失败')
    }
  } catch (error) {
    logger.error('保存描述失败:', error)
    ElMessage.error(error.message || '保存描述失败')
  } finally {
    descriptionLoading.value = false
  }
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedFiles.value.length === 0) {
    ElMessage.warning('请选择要删除的文件')
    return
  }

  try {
    const hasMediaFiles = selectedFiles.value.filter(file => file.isAddedToLibrary && file.mediaId)
    const message =
      hasMediaFiles.length > 0
        ? `确定要删除选中的 ${selectedFiles.value.length} 个文件吗？\n其中 ${hasMediaFiles.length} 个文件在媒体库中，删除后将同时删除文件和相关描述，此操作不可恢复！`
        : `确定要删除选中的 ${selectedFiles.value.length} 个文件吗？此操作不可恢复！`

    await ElMessageBox.confirm(message, '批量删除确认', {
      confirmButtonText: '删除',
      confirmButtonClass: 'el-button--danger',
      cancelButtonText: '取消',
      type: 'warning'
    })

    batchDeleting.value = true

    // 分离媒体库文件和普通文件
    const mediaIds = []
    const fileList = []

    selectedFiles.value.forEach(file => {
      if (file.isAddedToLibrary && file.mediaId) {
        mediaIds.push(file.mediaId)
      } else {
        let filePath = file.path
        if (!filePath && file.url) {
          try {
            const url = new URL(file.url)
            filePath = url.pathname
            if (filePath.startsWith('/api')) {
              filePath = filePath.substring(4)
            }
          } catch {
            filePath = file.url.replace(/^https?:\/\/[^/]+/, '')
            if (filePath.startsWith('/api')) {
              filePath = filePath.substring(4)
            }
          }
        }
        fileList.push({
          filename: file.name,
          filePath: filePath
        })
      }
    })

    // 并行执行批量删除
    const promises = []
    if (mediaIds.length > 0) {
      promises.push(deleteMedias(mediaIds))
    }
    if (fileList.length > 0) {
      promises.push(deleteFiles(fileList))
    }

    const results = await Promise.allSettled(promises)
    const messages = []
    let hasSuccess = false
    let hasError = false

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const response = result.value
        // 使用后端返回的消息
        if (response.message) {
          messages.push(response.message)
        }
        // 判断是否有成功删除
        if (response.code === 200 || response.code === 207) {
          const data = response.data
          if (data && data.successCount > 0) {
            hasSuccess = true
          }
          if (data && data.failCount > 0) {
            hasError = true
          }
        } else {
          hasError = true
        }
      } else {
        // Promise 被拒绝
        hasError = true
        const errorMsg =
          index === 0
            ? `媒体库删除失败: ${result.reason?.message || '未知错误'}`
            : `文件删除失败: ${result.reason?.message || '未知错误'}`
        messages.push(errorMsg)
      }
    })

    // 合并所有消息
    if (messages.length > 0) {
      // 如果只有一个消息，直接使用；如果有多个，用分号连接
      const combinedMessage = messages.length === 1 ? messages[0] : messages.join('；')
      if (hasSuccess) {
        ElMessage.success(combinedMessage)
      } else {
        ElMessage.error(combinedMessage)
      }
      selectedFiles.value = []
      // 刷新列表
      await loadFileList()
    } else {
      ElMessage.error('批量删除失败')
      // 即使全部失败，也刷新列表以确保数据同步
      await loadFileList()
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      logger.error('批量删除失败:', error)
      ElMessage.error('批量删除失败')
      // 出错时也刷新列表
      await loadFileList()
    }
  } finally {
    batchDeleting.value = false
  }
}

const handleDelete = async row => {
  try {
    const hasMedia = row.isAddedToLibrary && row.mediaId
    const message = hasMedia
      ? `确定要删除文件 "${row.name}" 吗？\n删除后将同时删除文件和相关描述，此操作不可恢复！`
      : `确定要删除文件 "${row.name}" 吗？`

    await ElMessageBox.confirm(message, '删除确认', {
      confirmButtonText: '删除',
      confirmButtonClass: 'el-button--danger',
      cancelButtonText: '取消',
      type: 'warning'
    })

    loading.value = true

    // 如果文件在媒体库中，先删除媒体库记录（会自动删除文件）
    if (hasMedia) {
      const response = await deleteMedia(row.mediaId)
      if (response.code === 200) {
        ElMessage.success('删除成功!文件和相关描述已一并删除。')
        await loadFileList()
        return
      } else {
        ElMessage.error(response.message || '删除失败')
        return
      }
    }

    // 否则只删除文件
    let filePath = row.path
    if (!filePath && row.url) {
      try {
        const url = new URL(row.url)
        filePath = url.pathname
        if (filePath.startsWith('/api')) {
          filePath = filePath.substring(4)
        }
      } catch {
        filePath = row.url.replace(/^https?:\/\/[^/]+/, '')
        if (filePath.startsWith('/api')) {
          filePath = filePath.substring(4)
        }
      }
    }
    const response = await deleteFile(row.name, filePath)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      await loadFileList()
    } else {
      ElMessage.error(response.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      logger.error('删除文件失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  } finally {
    loading.value = false
  }
}

// 下载文件
const handleDownload = row => {
  // 获取图片完整 URL
  const getImageUrl = url => {
    if (!url) return ''
    if (typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
      return url
    }
    if (typeof url === 'object') {
      return url.url || url.path || ''
    }
    return url
  }
  const url = getImageUrl(row.url)
  const link = document.createElement('a')
  link.href = url
  link.download = row.name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  ElMessage.success('开始下载文件')
}

// 视频预览
const handleVideoPreview = row => {
  // 获取图片完整 URL
  const getImageUrl = url => {
    if (!url) return ''
    if (typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
      return url
    }
    if (typeof url === 'object') {
      return url.url || url.path || ''
    }
    return url
  }
  videoPreviewUrl.value = getImageUrl(row.url)
  videoPreviewTitle.value = row.name || '视频预览'
  videoPreviewVisible.value = true
}

// 视频预览关闭
const handleVideoPreviewClose = () => {
  videoPreviewUrl.value = ''
  videoPreviewVisible.value = false
}

// 打开批量添加描述对话框
const handleOpenBatchDescriptionDialog = () => {
  const filesToAddDesc = selectedFiles.value
  if (filesToAddDesc.length === 0) {
    ElMessage.warning('请选择文件')
    return
  }

  // 初始化描述列表（至少一个空描述）
  batchDescriptions.value = [{ text: '' }]
  batchDescriptionDialogVisible.value = true
}

// 关闭批量添加描述对话框
const handleBatchDescriptionDialogClose = () => {
  batchDescriptionDialogVisible.value = false
  batchDescriptions.value = [{ text: '' }]
}

// 确认批量添加描述
const confirmBatchAddDescription = async descriptions => {
  // 从事件参数获取描述数据
  const validDescriptions = descriptions
    .map(desc => desc.text.trim())
    .filter(text => text.length > 0)

  if (validDescriptions.length === 0) {
    ElMessage.warning('至少需要输入一条描述')
    return
  }

  const filesToAddDesc = selectedFiles.value
  if (filesToAddDesc.length === 0) {
    ElMessage.warning('请选择文件')
    return
  }

  batchDescriptionLoading.value = true
  try {
    const response = await batchCreateMedia(filesToAddDesc.map(file => mediaData(file, validDescriptions)))
    if (![200, 207].includes(response.code)) throw new Error(response.message || '批量添加描述失败')
    const { successCount, failCount } = response.data
    if (failCount) ElMessage.warning('成功 ' + successCount + ' 个，失败 ' + failCount + ' 个')
    else ElMessage.success('已为 ' + successCount + ' 个文件添加描述')
    handleBatchDescriptionDialogClose()
    await loadFileList()
  } catch (error) {
    ElMessage.error(error.message || '批量添加描述失败')
  } finally {
    batchDescriptionLoading.value = false
  }
}

// 编辑 Markdown 文件
const handleEditMarkdown = row => {
  currentMarkdownFile.value = row
  markdownEditorVisible.value = true
}

// 关闭 Markdown 编辑器
const markdownEditor = ref()
function closeMarkdown(done) {
  if (!markdownEditor.value?.hasChanges) return done()
  markdownEditor.value.cancel()
}
const handleMarkdownEditorClose = () => {
  markdownEditorVisible.value = false
  currentMarkdownFile.value = null
}

// 获取 Markdown 文件 URL
const getMarkdownFileUrl = file => {
  if (!file) return ''
  // 优先使用 path，如果没有则使用 url
  let url = file.path || file.url || ''
  // 如果 url 不是完整 URL，需要添加 API 前缀
  if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
    const baseUrl = import.meta.env.VITE_API_PREFIX || '/api'
    if (baseUrl.startsWith('http')) {
      return `${baseUrl}${url}`
    }
    return `${window.location.protocol}//${window.location.host}${baseUrl}${url}`
  }
  return url
}

// Markdown 保存成功
const handleMarkdownSave = () => {
  ElMessage.success('Markdown 文件保存成功')
  // 刷新文件列表
  loadFileList()
}
</script>

<style lang="scss" scoped>
.file-manager-page {
  .card-header { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .page-heading { display: grid; gap: 3px; min-width: 0; }
  .page-heading h2 { margin: 0; font-size: clamp(22px, 3vw, 28px); font-weight: 650; letter-spacing: -.035em; color: #1d1d1f; }
  .page-heading > span, .upload-hint { font-size: 13px; color: #6e6e73; }
  .card-header .el-button { margin: 0; min-height: 40px; }

  .upload-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px 20px;
    flex-wrap: wrap;
    padding: 18px 20px;
    margin-bottom: 24px;
    border-radius: 18px;
    background: #f5f5f7;
  }
  .upload-settings { min-width: 0; flex: 1 1 240px; }
  .upload-target { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
  .upload-target label { font-weight: 600; font-size: 14px; color: #1d1d1f; }
  .upload-target :deep(.media-group-select) { flex: 1 1 140px; max-width: 240px; }
  .upload-hint { margin: 8px 0 0; line-height: 1.5; }
  .upload-control { width: auto; min-width: 0; max-width: 100%; }
  .upload-control :deep(.el-button) { border-radius: 999px; min-height: 44px; padding-inline: 20px; margin: 0; }
  .upload-control :deep(.el-upload-list) { max-width: min(100%, 260px); }
  .library-toolbar { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; margin-bottom: 18px; }
  .group-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
  .group-toolbar .el-button { min-height: 44px; margin: 0; }
  .group-toolbar :deep(.media-group-select) { width: clamp(130px, 15vw, 200px); }
  .move-summary { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
  .move-icon { width: 48px; height: 48px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 14px; color: #0066cc; background: #eef5ff; }
  .move-summary > div:last-child { min-width: 0; display: grid; gap: 4px; }
  .move-summary strong { font-size: 15px; color: #1d1d1f; }
  .move-summary span { font-size: 13px; color: #6e6e73; }
  .move-target { display: grid; gap: 8px; }
  .move-target label { font-size: 14px; font-weight: 600; color: #1d1d1f; }
  .move-target :deep(.media-group-select) { width: 100%; }
}
@media (max-width: 600px) {
  .file-manager-page {
    .card-header { flex-wrap: nowrap; gap: 10px; }
    .upload-strip { padding: 14px; gap: 12px; }
    .upload-settings { flex-basis: 100%; }
    .upload-target :deep(.media-group-select) { max-width: none; }
    .upload-control { margin-left: auto; }
    .group-toolbar { width: 100%; }
    .group-toolbar :deep(.media-group-select) { flex: 1 1 125px; width: auto; }
  }
}
</style>
