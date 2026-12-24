<template>
  <div class="page-management">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>我的页面</span>
          <div>
            <el-button type="primary" @click="handleCreate" :icon="Plus"> 新增页面 </el-button>
            <el-button @click="loadPageList" :loading="loading" :icon="Refresh"> 刷新 </el-button>
          </div>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索页面名称"
          style="width: 300px"
          clearable
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="filterIsPublished"
          placeholder="发布状态"
          clearable
          style="width: 120px; margin-left: 10px"
          @change="handleFilterChange"
        >
          <el-option label="已发布" :value="true" />
          <el-option label="未发布" :value="false" />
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

      <!-- 页面表格 -->
      <el-table
        v-loading="loading"
        :data="pageList"
        stripe
        style="width: 100%"
        :empty-text="loading ? '加载中...' : '暂无页面数据'"
      >
        <el-table-column prop="name" label="页面名称" width="200" />
        <el-table-column prop="_id" label="页面 ID" width="155" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column label="组件数量" width="120" align="center">
          <template #default="{ row }">
            {{ row.count }}
          </template>
        </el-table-column>
        <el-table-column prop="order" label="排序" width="80" align="center" />
        <el-table-column prop="isPublished" label="发布状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.isPublished ? 'success' : 'info'">
              {{ row.isPublished ? '已发布' : '未发布' }}
            </el-tag>
          </template>
        </el-table-column>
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
        <el-table-column label="操作" width="400" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              size="small"
              @click="$router.push({ name: 'PageStudio', params: { id: row._id } })"
              >搭建</el-button
            >
            <el-button type="success" link size="small" @click="handleViewPage(row)">
              查看
            </el-button>
            <el-button type="info" link size="small" @click="handleCopyLink(row)">
              复制链接
            </el-button>
            <el-button type="primary" link size="small" @click="handleEdit(row)"> 编辑 </el-button>
            <el-button
              v-if="row.isPublished"
              type="warning"
              link
              size="small"
              @click="handleTogglePublish(row)"
            >
              下线
            </el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)"> 删除 </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination" v-if="pageList.length > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="getPageSizeOptions('standard')"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 创建/编辑页面对话框 -->
    <ModernDialog
      v-model="editDialogVisible"
      :title="isEdit ? '编辑页面' : '新增页面'"
      :close-on-click-modal="false"
      confirm-text="确定"
      :confirm-loading="editLoading"
      @confirm="confirmEdit"
      @close="handleDialogClose"
    >
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="100px">
        <el-form-item label="页面名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入页面名称" />
        </el-form-item>
        <el-form-item label="页面描述" prop="description">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入页面描述"
          />
        </el-form-item>
        <el-form-item label="排序" prop="order">
          <el-input-number v-model="editForm.order" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态" prop="isActive">
          <el-switch v-model="editForm.isActive" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
    </ModernDialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { layout } from '@/api/studio'
import { useRouter } from 'vue-router'
import { useClipboard } from '@vueuse/core'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import { getPageList, createPage, updatePage, deletePage } from '@/api/page'
import ModernDialog from '@/components/ModernDialog.vue'
import { getFullPageUrl, isPageAccessible } from '@/utils/pageUtils'
import { debounce } from 'lodash-es'
import { DEFAULT_PAGE, getDefaultPageSize, getPageSizeOptions } from '@/config/pagination'

defineOptions({
  name: 'PageManagement'
})

const router = useRouter()
const { copy } = useClipboard()

const searchKeyword = ref('')
const filterIsPublished = ref(null)
const filterIsActive = ref(null)
const loading = ref(false)
const currentPage = ref(DEFAULT_PAGE)
const pageSize = ref(getDefaultPageSize('list'))
const total = ref(0)
const pageList = ref([])

// 编辑相关
const editDialogVisible = ref(false)
const editLoading = ref(false)
const editFormRef = ref(null)
const isEdit = ref(false)
const editForm = ref({
  _id: '',
  name: '',
  description: '',
  order: 0,
  isActive: true
})

// 表单验证规则
const editRules = {
  name: [{ required: true, message: '请输入页面名称', trigger: 'blur' }]
}

// 加载页面列表
const loadPageList = async () => {
  loading.value = true
  try {
    const params = {
      summary: true,
      page: currentPage.value,
      limit: pageSize.value
    }

    if (searchKeyword.value) {
      params.name = searchKeyword.value
    }
    if (typeof filterIsPublished.value === 'boolean') {
      params.isPublished = filterIsPublished.value
    }
    if (typeof filterIsActive.value === 'boolean') {
      params.isActive = filterIsActive.value
    }

    const response = await getPageList(params)
    if (response.code === 200 && response.data) {
      pageList.value = response.data.list || []
      total.value = response.data.total || 0
    } else {
      ElMessage.error(response.message || '获取页面列表失败')
    }
  } catch (error) {
    console.error('加载页面列表失败:', error)
    ElMessage.error(error.message || '获取页面列表失败')
  } finally {
    loading.value = false
  }
}

// 初始化加载
onMounted(() => {
  loadPageList()
})

// 搜索处理（防抖）
const handleSearch = debounce(() => {
  currentPage.value = DEFAULT_PAGE
  loadPageList()
}, 500)

// 筛选处理
const handleFilterChange = () => {
  currentPage.value = DEFAULT_PAGE
  loadPageList()
}

// 创建页面
const handleCreate = () => {
  isEdit.value = false
  editForm.value = {
    _id: '',
    name: '',
    description: '',
    order: 0,
    isActive: true
  }
  editDialogVisible.value = true
}

// 编辑页面
const handleEdit = row => {
  isEdit.value = true
  editForm.value = {
    _id: row._id,
    name: row.name,
    description: row.description || '',
    order: row.order || 0,
    isActive: row.isActive !== false
  }
  editDialogVisible.value = true
}

// 删除页面
const handleDelete = async row => {
  try {
    await ElMessageBox.confirm(`确定要删除页面 "${row.name}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    loading.value = true
    const response = await deletePage(row._id || row.id)
    if (response.code === 200) {
      ElMessage.success('删除成功')
      loadPageList()
    } else {
      ElMessage.error(response.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除页面失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  } finally {
    loading.value = false
  }
}

// 查看页面
const handleViewPage = row => {
  if (!isPageAccessible(row)) {
    ElMessage.warning('该页面未发布或已禁用，无法查看')
    return
  }

  const fullUrl = getFullPageUrl(row)
  if (!fullUrl) {
    ElMessage.error('无法生成页面链接')
    return
  }

  // 在新标签页打开
  window.open(fullUrl, '_blank')
}

// 复制页面链接
const handleCopyLink = async row => {
  if (!isPageAccessible(row)) {
    ElMessage.warning('该页面未发布或已禁用，无法复制链接')
    return
  }

  const fullUrl = getFullPageUrl(row)
  if (!fullUrl) {
    ElMessage.error('无法生成页面链接')
    return
  }

  try {
    await copy(fullUrl)
    ElMessage.success('链接已复制到剪贴板')
  } catch (error) {
    console.error('复制失败:', error)
    ElMessage.error('复制失败，请手动复制')
  }
}

// 切换发布状态
const handleTogglePublish = async row => {
  try {
    await ElMessageBox.confirm(`确定下线页面「${row.name}」吗？`, '下线页面')
    loading.value = true
    await layout('unpublish', { id: row._id, revision: row.revision ?? 0 })
    ElMessage.success('已下线')
    await loadPageList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('切换发布状态失败:', error)
      ElMessage.error(error.message || '操作失败')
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

    editLoading.value = true

    const submitData = {
      name: editForm.value.name.trim(),
      description: editForm.value.description.trim(),
      order: editForm.value.order || 0,
      isActive: editForm.value.isActive
    }

    let response
    if (isEdit.value) {
      response = await updatePage(editForm.value._id, submitData)
    } else {
      response = await createPage(submitData)
    }

    if (response.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      const created = !isEdit.value
      editDialogVisible.value = false
      if (created) return router.push({ name: 'PageStudio', params: { id: response.data._id } })
      loadPageList()
    } else {
      ElMessage.error(response.message || (isEdit.value ? '更新失败' : '创建失败'))
    }
  } catch (error) {
    if (error !== false) {
      console.error('保存页面失败:', error)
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
    description: '',
    order: 0,
    isActive: true
  }
}

// 分页处理
const handleSizeChange = val => {
  pageSize.value = val
  currentPage.value = DEFAULT_PAGE
  loadPageList()
}

const handlePageChange = val => {
  currentPage.value = val
  loadPageList()
}
</script>

<style lang="scss" scoped>
.page-management {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    font-size: 16px;
  }

  .search-bar {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
  }

  .pagination {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
