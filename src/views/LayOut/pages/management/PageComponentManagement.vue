<template>
  <div class="page-component-management">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>组件管理</span>
          <div>
            <el-button type="primary" @click="handleCreate" :icon="Plus"> 新增组件 </el-button>
            <el-button @click="loadComponentList" :loading="loading" :icon="Refresh">
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <AdminSearch v-model="searchKeyword" placeholder="搜索组件名称" @search="handleSearch" />
        <el-select
          v-model="filterDisplayType"
          placeholder="展示类型"
          clearable
          style="width: min(100%, 150px)"
          @change="handleFilterChange"
        >
          <el-option
            v-for="option in displayTypeOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <el-select
          v-model="filterIsActive"
          placeholder="状态"
          clearable
          style="width: 120px; margin-left: 10px"
          @change="handleFilterChange"
        >
          <el-option label="启用" :value="true" />
          <el-option label="禁用" :value="false" />
        </el-select>
      </div>

      <!-- 组件表格 -->
      <AdminTable
        v-loading="loading"
        :data="componentList"
        stripe
        style="width: 100%"
        :empty-text="loading ? '加载中...' : '暂无组件数据'"
      >
        <el-table-column prop="name" label="组件名称" width="200" />
        <el-table-column prop="link" label="链接" min-width="220">
          <template #default="{ row }">
            <el-link v-if="row.link" :href="row.link" type="primary" target="_blank">
              {{ row.link }}
            </el-link>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="displayType" label="展示类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getDisplayTypeTagType(row.displayType)">
              {{ getDisplayTypeLabel(row.displayType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="组件项数量" width="120" align="center">
          <template #default="{ row }">
            {{ row.items?.length || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="order" label="排序" width="80" align="center" />
        <el-table-column prop="isActive" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.isActive !== false ? 'success' : 'danger'">
              {{ row.isActive !== false ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ row.createdAt ? new Date(row.createdAt).toLocaleString('zh-CN') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)"> 编辑 </el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)"> 删除 </el-button>
          </template>
        </el-table-column>
      </AdminTable>

      <!-- 分页 -->
      <div class="pagination" v-if="total > 0">
        <AdminPagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 创建/编辑组件对话框 -->
    <ModernDialog
      v-model="editDialogVisible"
      width="min(800px,94vw)"
      :title="isEdit ? '编辑组件' : '新增组件'"
      :close-on-click-modal="false"
      confirm-text="确定"
      :confirm-loading="editLoading"
      @confirm="confirmEdit"
      @close="handleDialogClose"
    >
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="100px">
        <el-form-item label="组件名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入组件名称" />
        </el-form-item>
        <el-form-item label="组件链接" prop="link">
          <el-input v-model="editForm.link" placeholder="请输入跳转链接（可选）" clearable />
        </el-form-item>
        <el-form-item label="展示类型" prop="displayType">
          <el-select
            v-model="editForm.displayType"
            placeholder="请选择展示类型"
            style="width: 100%"
          >
            <el-option
              v-for="option in displayTypeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="order">
          <el-input-number v-model="editForm.order" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态" prop="isActive">
          <el-switch v-model="editForm.isActive" active-text="启用" inactive-text="禁用" />
        </el-form-item>

        <!-- 滚动快照宽度模式配置 -->
        <el-form-item v-if="editForm.displayType === DISPLAY_TYPES.SCROLL_SNAP" label="宽度模式">
          <el-radio-group v-model="editForm.widthMode">
            <el-radio label="wide">宽模式（最大720px）</el-radio>
            <el-radio label="narrow">窄模式（最大480px）</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 组件项管理 -->
        <el-form-item label="组件项">
          <div class="items-container">
            <div v-for="(item, itemIndex) in editForm.items" :key="itemIndex" class="item-card">
              <div class="item-header">
                <span class="item-title">组件项 {{ itemIndex + 1 }}</span>
                <el-button type="danger" size="small" :icon="Delete" @click="removeItem(itemIndex)">
                  删除
                </el-button>
              </div>
              <div class="item-content">
                <!-- 媒体选择 -->
                <div class="media-section">
                  <div class="section-label">媒体</div>
                  <div v-if="item.media?.url" class="media-preview">
                    <!-- 图片预览 -->
                    <el-image
                      v-if="item.media.type === FILE_TYPES.IMAGE"
                      :src="getMediaUrl(item.media.url)"
                      fit="cover"
                      style="width: 150px; height: 150px; border-radius: 4px"
                      :preview-src-list="[getMediaUrl(item.media.url)]"
                    >
                      <template #error>
                        <div class="image-error">
                          <el-icon><Picture /></el-icon>
                        </div>
                      </template>
                    </el-image>
                    <!-- 视频预览 -->
                    <video
                      v-else-if="item.media.type === FILE_TYPES.VIDEO"
                      :src="getMediaUrl(item.media.url)"
                      controls
                      style="width: 150px; height: 150px; border-radius: 4px"
                    />
                    <!-- 其他类型预览 -->
                    <div
                      v-else
                      class="media-placeholder"
                      style="
                        width: 150px;
                        height: 150px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        background: rgba(255, 255, 255, 0.05);
                        border-radius: 4px;
                      "
                    >
                      <div style="text-align: center">
                        <el-icon style="font-size: 32px; color: var(--el-text-color-secondary)">
                          <Document v-if="item.media.type === FILE_TYPES.DOCUMENT" />
                          <Folder v-else-if="item.media.type === FILE_TYPES.ARCHIVE" />
                          <Document v-else-if="item.media.type === FILE_TYPES.TEXT" />
                          <QuestionFilled v-else />
                        </el-icon>
                        <div
                          style="
                            margin-top: 8px;
                            font-size: 12px;
                            color: var(--el-text-color-secondary);
                          "
                        >
                          {{ FILE_TYPE_LABELS[item.media.type] || '未知类型' }}
                        </div>
                      </div>
                    </div>
                    <div class="media-info">
                      <div>{{ item.media.filename || '未命名' }}</div>
                      <div class="media-type-tag">
                        <el-tag :type="FILE_TYPE_TAG_TYPES[item.media.type] || ''" size="small">
                          {{ FILE_TYPE_LABELS[item.media.type] || item.media.type || '未知' }}
                        </el-tag>
                      </div>
                    </div>
                    <el-button
                      type="primary"
                      size="small"
                      width="200px"
                      @click="openMediaSelector(itemIndex)"
                    >
                      更换媒体
                    </el-button>
                  </div>
                  <el-button
                    v-else
                    type="primary"
                    :icon="Plus"
                    @click="openMediaSelector(itemIndex)"
                  >
                    选择媒体
                  </el-button>
                </div>

                <!-- 描述列表 -->
                <div class="descriptions-section">
                  <div class="section-label">描述</div>
                  <div
                    v-for="(desc, descIndex) in item.descriptions"
                    :key="descIndex"
                    class="description-item"
                  >
                    <el-input
                      v-model="item.descriptions[descIndex].text"
                      placeholder="请输入描述文本"
                      type="textarea"
                      :autosize="{ minRows: 2, maxRows: 6 }"
                      @blur="handleDescriptionBlur(itemIndex, descIndex)"
                    />
                    <el-button
                      type="danger"
                      size="small"
                      :icon="Delete"
                      @click="removeDescription(itemIndex, descIndex)"
                    >
                      删除
                    </el-button>
                  </div>
                  <el-button
                    type="primary"
                    plain
                    round
                    :icon="Plus"
                    @click="addDescription(itemIndex)"
                  >
                    添加描述
                  </el-button>
                </div>

                <!-- 链接地址 -->
                <div class="link-section">
                  <div class="section-label">链接地址</div>
                  <el-input v-model="item.link" placeholder="请输入跳转链接（可选）" clearable />
                </div>
              </div>
            </div>
            <el-button
              type="primary"
              :icon="Plus"
              @click="addItem"
              style="margin-top: 10px"
              round
            >
              添加组件项
            </el-button>
          </div>
        </el-form-item>
      </el-form>
    </ModernDialog>

    <!-- 媒体选择对话框 -->
    <ModernDialog
      v-model="mediaSelectorVisible"
      width="min(900px,94vw)"
      title="选择媒体"
      :close-on-click-modal="false"
      :confirm-loading="mediaLoading"
      :confirm-disabled="!selectedMedia"
      confirm-text="使用素材"
      @confirm="confirmMediaSelection"
    >
      <div class="media-selector">
        <div class="media-filter">
          <MediaGroupSelect v-model="mediaGroupFilter" :groups="groups" :loading="groupLoading" @change="handleMediaSearch" />
          <AdminSearch v-model="mediaSearchKeyword" placeholder="搜索媒体" @search="handleMediaSearch" />
          <el-select
            v-model="mediaFilterType"
            placeholder="媒体类型"
            clearable
            style="width: min(100%, 150px)"
            @change="handleMediaSearch"
          >
            <el-option
              v-for="(label, type) in FILE_TYPE_LABELS"
              :key="type"
              :label="label"
              :value="type"
            />
          </el-select>
        </div>
        <div class="media-list" v-loading="mediaLoading">
          <div
            v-for="media in mediaList"
            :key="media._id"
            class="media-item"
            :class="{ selected: selectedMedia?._id === media._id }"
            role="button"
            tabindex="0"
            :aria-pressed="selectedMedia?._id === media._id"
            @click="selectMedia(media)"
            @keydown.enter.prevent="selectMedia(media)"
            @keydown.space.prevent="selectMedia(media)"
          >
            <!-- 图片预览 -->
            <el-image
              v-if="media.type === FILE_TYPES.IMAGE"
              :src="getMediaUrl(media.url)"
              fit="cover"
              class="media-preview"
            >
              <template #error>
                <div class="image-error">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
            <!-- 视频预览 -->
            <video
              v-else-if="media.type === FILE_TYPES.VIDEO"
              :src="getMediaUrl(media.url)"
              class="media-preview"
              muted preload="metadata"
            />
            <!-- 其他类型预览 -->
            <div
              v-else
              class="media-preview media-placeholder"
            >
              <div style="text-align: center">
                <el-icon style="font-size: 32px; color: var(--el-text-color-secondary)">
                  <Document v-if="media.type === FILE_TYPES.DOCUMENT" />
                  <Folder v-else-if="media.type === FILE_TYPES.ARCHIVE" />
                  <Document v-else-if="media.type === FILE_TYPES.TEXT" />
                  <QuestionFilled v-else />
                </el-icon>
                <div
                  style="margin-top: 8px; font-size: 12px; color: var(--el-text-color-secondary)"
                >
                  {{ FILE_TYPE_LABELS[media.type] || '未知类型' }}
                </div>
              </div>
            </div>
            <div class="media-item-info">
              <div class="media-item-name">{{ media.filename || '未命名' }}</div>
              <el-tag :type="FILE_TYPE_TAG_TYPES[media.type] || ''" size="small">
                {{ FILE_TYPE_LABELS[media.type] || media.type || '未知' }}
              </el-tag>
            </div>
          </div>
        </div>
        <el-empty v-if="!mediaLoading && !mediaList.length" description="没有匹配的素材" />
        <div class="media-pagination" v-if="mediaTotal > 0">
          <AdminPagination
            v-model:current-page="mediaCurrentPage"
            v-model:page-size="mediaPageSize"
            variant="media"
            :total="mediaTotal"
            @size-change="handleMediaSizeChange"
            @current-change="handleMediaPageChange"
          />
        </div>
      </div>
    </ModernDialog>
  </div>
</template>

<script setup>
import MediaGroupSelect from '@/components/MediaGroupSelect.vue'
import { useMediaGroups } from '@/composables/useMediaGroups'
import { useListLoader } from '@/composables/useListLoader'
import AdminPagination from '@/components/AdminPagination.vue'
import AdminTable from '@/components/AdminTable.vue'
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Delete,
  Refresh,
  Picture,
  Document,
  Folder,
  QuestionFilled
} from '@element-plus/icons-vue'
import {
  getPageComponentList,
  createPageComponent,
  updatePageComponent,
  deletePageComponent,
  getPageComponentById
} from '@/api/pageComponent'
import { getMediaList } from '@/api/media'
import ModernDialog from '@/components/ModernDialog.vue'
import {
  getDisplayTypeLabel,
  getDisplayTypeTagType,
  getDisplayTypeOptions,
  DEFAULT_DISPLAY_TYPE,
  DISPLAY_TYPES
} from '@/config/displayType'
import { DEFAULT_PAGE, getDefaultPageSize } from '@/config/pagination'
import { FILE_TYPES, FILE_TYPE_LABELS, FILE_TYPE_TAG_TYPES } from '@/config/fileType'
import AdminSearch from '@/components/AdminSearch.vue'

defineOptions({
  name: 'PageComponentManagement'
})

const searchKeyword = ref('')
const filterDisplayType = ref('')
const filterIsActive = ref(null)
const loading = ref(false)
const currentPage = ref(DEFAULT_PAGE)
const pageSize = ref(getDefaultPageSize('list'))
const total = ref(0)
const componentList = ref([])

// 编辑相关
const editDialogVisible = ref(false)
const editLoading = ref(false)
const editFormRef = ref(null)
const isEdit = ref(false)
const editForm = ref({
  _id: '',
  name: '',
  link: '',
  displayType: DEFAULT_DISPLAY_TYPE,
  items: [],
  order: 0,
  isActive: true,
  widthMode: 'wide' // 滚动快照宽度模式：'wide' 或 'narrow'
})

// 表单验证规则
const editRules = {
  name: [{ required: true, message: '请输入组件名称', trigger: 'blur' }],
  displayType: [{ required: true, message: '请选择展示类型', trigger: 'change' }]
}

// 媒体选择器相关
const mediaSelectorVisible = ref(false)
const mediaLoading = ref(false)
const mediaList = ref([])
const mediaCurrentPage = ref(DEFAULT_PAGE)
const mediaPageSize = ref(getDefaultPageSize('media'))
const mediaTotal = ref(0)
const mediaSearchKeyword = ref('')
const mediaFilterType = ref('')
const mediaGroupFilter = ref('all')
const { groups, groupLoading, loadGroups } = useMediaGroups()
const selectedMedia = ref(null)
const currentItemIndex = ref(-1)

// 展示类型选项
const displayTypeOptions = getDisplayTypeOptions()
const MEDIA_OPTIONAL_TYPES = [DISPLAY_TYPES.HEADER, DISPLAY_TYPES.FOOTER]

// 加载组件列表
const loadComponentList = useListLoader(loading, () => getPageComponentList({
  page: currentPage.value,
  limit: pageSize.value,
  name: searchKeyword.value.trim() || undefined,
  displayType: filterDisplayType.value || undefined,
  isActive: filterIsActive.value ?? undefined
}), data => {
  componentList.value = data.list
  total.value = data.total
})

// 初始化加载
onMounted(() => {
  loadComponentList()
})

// 搜索处理
const handleSearch = () => {
  currentPage.value = DEFAULT_PAGE
  loadComponentList()
}

// 筛选处理
const handleFilterChange = () => {
  currentPage.value = DEFAULT_PAGE
  loadComponentList()
}

// 创建组件
const handleCreate = () => {
  isEdit.value = false
  editForm.value = {
    _id: '',
    name: '',
    link: '',
    displayType: DEFAULT_DISPLAY_TYPE,
    items: [],
    order: 0,
    isActive: true,
    widthMode: 'wide'
  }
  editDialogVisible.value = true
}

// 编辑组件
const handleEdit = async row => {
  try {
    loading.value = true
    const response = await getPageComponentById(row._id || row.id)
    if (response.code === 200 && response.data) {
      isEdit.value = true
      const data = response.data
      editForm.value = {
        _id: data._id?.toString() || data._id, // 确保 ID 是字符串
        name: data.name || '',
        link: data.link || '',
        displayType: data.displayType || DEFAULT_DISPLAY_TYPE,
        items: (data.items || []).map(item => ({
          media: {
            mediaId: item.media?.mediaId?.toString() || item.media?.mediaId || null,
            url: item.media?.url || '',
            type: item.media?.type || 'image',
            filename: item.media?.filename || ''
          },
          descriptions: (item.descriptions || []).map(desc => ({
            text: typeof desc === 'string' ? desc : desc.text || '',
            createdAt: desc.createdAt || new Date()
          })),
          link: item.link || ''
        })),
        order: data.order || 0,
        isActive: data.isActive !== false,
        widthMode: data.widthMode || 'wide' // 读取 widthMode，默认为 'wide'
      }
      editDialogVisible.value = true
    } else {
      ElMessage.error(response.message || '获取组件详情失败')
    }
  } catch (error) {
    console.error('获取组件详情失败:', error)
    ElMessage.error(error.message || '获取组件详情失败')
  } finally {
    loading.value = false
  }
}

// 删除组件
const handleDelete = async row => {
  try {
    await ElMessageBox.confirm(
      `确定要删除组件 "${row.name}" 吗？如果该组件正在被页面使用，将无法删除。`,
      '提示',
      {
        confirmButtonText: '删除',
        confirmButtonClass: 'el-button--danger',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    loading.value = true
    const response = await deletePageComponent(row._id || row.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      await loadComponentList()
    } else {
      ElMessage.error(response.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('删除组件失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  } finally {
    loading.value = false
  }
}

// 确认编辑
const confirmEdit = async () => {
  if (!editFormRef.value) return

  try {
    await editFormRef.value.validate()

    // 验证至少有一个组件项
    if (editForm.value.items.length === 0) {
      ElMessage.warning('请至少添加一个组件项')
      return
    }

    const requiresMedia = !MEDIA_OPTIONAL_TYPES.includes(editForm.value.displayType)
    if (requiresMedia) {
      // 验证每个组件项都有媒体
      for (let i = 0; i < editForm.value.items.length; i++) {
        const item = editForm.value.items[i]
        if (!item.media || !item.media.url) {
          ElMessage.warning(`组件项 ${i + 1} 缺少媒体`)
          return
        }
        // 确保 media.type 存在
        if (!item.media.type) {
          ElMessage.warning(`组件项 ${i + 1} 缺少媒体类型`)
          return
        }
        // 确保 media.type 是有效的值（支持所有文件类型）
        const validTypes = [
          FILE_TYPES.IMAGE,
          FILE_TYPES.VIDEO,
          FILE_TYPES.DOCUMENT,
          FILE_TYPES.ARCHIVE,
          FILE_TYPES.TEXT,
          FILE_TYPES.OTHER
        ]
        if (!validTypes.includes(item.media.type)) {
          ElMessage.warning(`组件项 ${i + 1} 的媒体类型无效: ${item.media.type}`)
          return
        }
      }
    }

    editLoading.value = true

    const submitData = {
      name: editForm.value.name.trim(),
      link: editForm.value.link ? editForm.value.link.trim() : '',
      displayType: editForm.value.displayType,
      items: editForm.value.items.map(item => ({
        media: {
          mediaId: item.media?.mediaId?.toString() || item.media?.mediaId || null,
          url: item.media?.url || '',
          type: item.media?.type || FILE_TYPES.IMAGE, // 确保有默认值
          filename: item.media?.filename || ''
        },
        descriptions: (item.descriptions || []).map(desc => ({
          text: typeof desc === 'string' ? desc : desc.text || '',
          createdAt: desc.createdAt || new Date()
        })),
        link: item.link ? item.link.trim() : ''
      })),
      order: editForm.value.order || 0,
      isActive: editForm.value.isActive
    }

    // 如果是滚动快照类型，添加 widthMode
    if (editForm.value.displayType === DISPLAY_TYPES.SCROLL_SNAP) {
      submitData.widthMode = editForm.value.widthMode || 'wide'
    }

    let response
    if (isEdit.value) {
      response = await updatePageComponent(editForm.value._id, submitData)
    } else {
      response = await createPageComponent(submitData)
    }

    if (response.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      editDialogVisible.value = false
      loadComponentList()
    } else {
      ElMessage.error(response.message || (isEdit.value ? '更新失败' : '创建失败'))
    }
  } catch (error) {
    if (error !== false) {
      console.error('保存组件失败:', error)
      ElMessage.error(error.message || '保存失败')
    }
  } finally {
    editLoading.value = false
  }
}

// 关闭对话框
const handleDialogClose = () => {
  editFormRef.value?.resetFields()
  editForm.value = {
    _id: '',
    name: '',
    link: '',
    displayType: DEFAULT_DISPLAY_TYPE,
    items: [],
    order: 0,
    isActive: true,
    widthMode: 'wide'
  }
  currentItemIndex.value = -1
  selectedMedia.value = null

}

// 添加组件项
const addItem = () => {
  editForm.value.items.push({
    media: {
      mediaId: null,
      url: '',
      type: FILE_TYPES.IMAGE, // 默认类型
      filename: ''
    },
    descriptions: [],
    link: ''
  })
}

// 删除组件项
const removeItem = index => {
  editForm.value.items.splice(index, 1)
}

// 添加描述
const addDescription = itemIndex => {
  if (!editForm.value.items[itemIndex].descriptions) {
    editForm.value.items[itemIndex].descriptions = []
  }
  editForm.value.items[itemIndex].descriptions.push({
    text: '',
    createdAt: new Date()
  })
}

// 删除描述
const removeDescription = (itemIndex, descIndex) => {
  editForm.value.items[itemIndex].descriptions.splice(descIndex, 1)
}

// 描述失焦处理
const handleDescriptionBlur = (itemIndex, descIndex) => {
  const desc = editForm.value.items[itemIndex].descriptions[descIndex]
  if (desc && !desc.createdAt) {
    desc.createdAt = new Date()
  }
}

// 打开媒体选择器
const openMediaSelector = itemIndex => {
  currentItemIndex.value = itemIndex
  selectedMedia.value = null
  mediaSelectorVisible.value = true
  mediaCurrentPage.value = DEFAULT_PAGE
  mediaGroupFilter.value = 'all'
  loadGroups()
  loadMediaList()
}

// 加载媒体列表
const loadMediaList = useListLoader(mediaLoading, () => getMediaList({
  page: mediaCurrentPage.value,
  limit: mediaPageSize.value,
  type: mediaFilterType.value || undefined,
  groupId: mediaGroupFilter.value,
  description: mediaSearchKeyword.value.trim() || undefined
}), data => {
  mediaList.value = data.list
  mediaTotal.value = data.total
})

function handleMediaSearch() {
  selectedMedia.value = null
  mediaList.value = []
  mediaCurrentPage.value = DEFAULT_PAGE
  loadMediaList()
}

// 选择媒体
const selectMedia = media => {
  selectedMedia.value = media
}

// 确认媒体选择
const confirmMediaSelection = () => {
  if (!selectedMedia.value || currentItemIndex.value === -1) {
    ElMessage.warning('请选择媒体')
    return
  }

  const item = editForm.value.items[currentItemIndex.value]
  if (!item) {
    ElMessage.error('组件项不存在')
    return
  }

  // 确保 mediaId 是字符串格式
  const mediaId = selectedMedia.value._id?.toString() || selectedMedia.value._id

  item.media = {
    mediaId: mediaId,
    url: selectedMedia.value.url || '',
    type: selectedMedia.value.type || FILE_TYPES.IMAGE, // 确保有默认值
    filename: selectedMedia.value.filename || ''
  }

  // 如果 descriptions 不存在，初始化为空数组
  if (!item.descriptions || !Array.isArray(item.descriptions)) {
    item.descriptions = []
  }

  mediaSelectorVisible.value = false
  selectedMedia.value = null
  currentItemIndex.value = -1
}

// 媒体分页处理
const handleMediaSizeChange = val => {
  selectedMedia.value = null
  mediaPageSize.value = val
  mediaCurrentPage.value = 1
  loadMediaList()
}

const handleMediaPageChange = val => {
  selectedMedia.value = null
  mediaCurrentPage.value = val
  loadMediaList()
}

// 获取媒体URL
const getMediaUrl = url => {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  const baseUrl = import.meta.env.VITE_API_PREFIX || '/api'
  if (baseUrl.startsWith('http')) {
    return `${baseUrl}${url}`
  }
  return `${window.location.protocol}//${window.location.host}${baseUrl}${url}`
}

// 使用公共配置的展示类型函数（已从 @/config/displayType 导入）

// 分页处理
const handleSizeChange = val => {
  pageSize.value = val
  currentPage.value = DEFAULT_PAGE
  loadComponentList()
}

const handlePageChange = val => {
  currentPage.value = val
  loadComponentList()
}
</script>

<style lang="scss" scoped>
.page-component-management {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    font-size: 16px;
  }

  .search-bar {
    margin-bottom: 20px;
    display: flex;
    align-items: center;
  }

  .pagination {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
  }

  .items-container {
    width: 100%;
  }

  .item-card {
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 15px;
    margin-bottom: 15px;
    background-color: #fafafa;
  }

  .item-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 1px solid #e4e7ed;
  }

  .item-title {
    font-weight: 600;
    font-size: 14px;
  }

  .item-content {
    display: flex;
    gap: 20px;
    flex-wrap: wrap;
    flex-direction: row;
    flex-direction: column;
  }

  .media-section,
  .descriptions-section,
  .link-section {
    flex: 1;
  }

  .section-label {
    font-weight: 500;
    margin-bottom: 10px;
    color: #606266;
  }

  .media-preview {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .media-info {
    font-size: 12px;
    color: #909399;
  }

  .media-type-tag {
    margin-top: 5px;
  }

  .description-item {
    display: flex;
    gap: 10px;
    margin-bottom: 10px;
  }

  .description-item .el-input {
    flex: 1;
  }

  .image-error {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    background-color: #f5f7fa;
    color: #909399;
  }

  .media-selector {
    .media-filter {
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
    }

    .media-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(132px, 100%), 1fr));
      gap: 12px;
      min-height: 120px;
      padding: 2px;
    }

    .media-item {
      border: 2px solid transparent;
      border-radius: 16px;
      overflow: hidden;
      min-width: 0;
      padding: 7px;
      background: #f5f5f7;
      cursor: pointer;
      transition: background-color .18s, border-color .18s;

      &:hover { background: #ebedf1; }
      &:focus-visible { outline: 2px solid #0071e3; outline-offset: 2px; }
      &.selected { border-color: #0071e3; background: #eef5ff; }
    }

    .media-preview {
      display: block;
      width: 100%;
      aspect-ratio: 1.12;
      border-radius: 10px;
      overflow: hidden;
      background: #e8e8ed;
      object-fit: cover;
    }
    .media-placeholder { display: grid; place-items: center; }
    .media-item-info { padding: 8px 2px 2px; }

    .media-item-name {
      font-size: 12px;
      color: #606266;
      margin-bottom: 5px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .media-pagination {
      margin-top: 20px;
      display: flex;
      justify-content: center;
      :deep(.el-pagination) { flex-wrap: wrap; justify-content: center; gap: 6px; }
    }
    @media (max-width: 420px) {
      .media-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .media-item { padding: 5px; }
      .media-filter > * { flex: 1 1 130px; min-width: 0; }
    }
  }
}
</style>
