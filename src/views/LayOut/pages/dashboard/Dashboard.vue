<template>
  <div class="dashboard-page">
    <header class="page-header">
      <h2>平台概览</h2>
      <el-button type="primary" :loading="loading" @click="loadStats">刷新</el-button>
    </header>

    <el-row :gutter="16" class="stats-row">
      <el-col v-for="stat in stats" :key="stat.label" :xs="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" :class="stat.color">
              <el-icon><component :is="stat.icon" /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stat.value ?? '—' }}</div>
              <div class="stat-label">{{ stat.label }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-alert v-if="failed.length" type="warning" :closable="false"
      :title="failed.join('、') + '加载失败，请刷新重试'" />

    <el-row :gutter="16" class="content-row">
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header><div class="card-header">最近活动</div></template>
          <el-timeline v-if="activities.length">
            <el-timeline-item v-for="event in activities" :key="event.id"
              :timestamp="event.time.toLocaleString('zh-CN')" placement="top">
              <h4>{{ event.title }}</h4>
              <p>{{ event.name }}</p>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else-if="!loading && !failed.length" description="暂无活动" />
          <el-skeleton v-else-if="loading" :rows="3" animated />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header><div class="card-header">快捷操作</div></template>
          <div class="quick-actions">
            <el-button v-for="action in actions" :key="action.route"
              :icon="action.icon" @click="router.push({ name: action.route })">
              {{ action.label }}
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { User, Box, Upload, Setting, Files } from '@element-plus/icons-vue'
import { getUserList } from '@/api/user'
import { findClothing } from '@/api/clothing'
import { getFileList } from '@/api/upload'
import { useUserStore } from '@/stores/user'

defineOptions({ name: 'Dashboard' })

const router = useRouter()
const user = useUserStore()
const loading = ref(false)
const failed = ref([])
const users = ref()
const clothing = ref()
const files = ref()
const formatNumber = value => value?.toLocaleString('zh-CN')

function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let index = 0
  while (bytes >= 1024 && index < units.length - 1) {
    bytes /= 1024
    index++
  }
  return bytes.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + ' ' + units[index]
}

const stats = computed(() => [
  { label: '用户总数', icon: User, color: 'user-icon', value: formatNumber(users.value?.total) },
  { label: '服装款数', icon: Box, color: 'clothing-icon', value: formatNumber(clothing.value?.pagination?.total) },
  { label: '我的文件', icon: Upload, color: 'upload-icon', value: formatNumber(files.value?.total) },
  { label: '我的文件总大小', icon: Files, color: 'size-icon', value: formatSize(files.value?.totalSize) }
])

const actions = computed(() => [
  { label: '用户管理', icon: User, route: 'AdminUsers', permission: 'users' },
  { label: '服装管理', icon: Box, route: 'AdminClothing', permission: 'clothing' },
  { label: '我的素材', icon: Upload, route: 'AdminUpload' },
  { label: '站点设置', icon: Setting, route: 'AdminSettings' }
].filter(action => !action.permission || user.hasMenuPermission(action.permission)))

const activities = computed(() => {
  const events = [
    ...(users.value?.users || []).map(item => ({
      id: 'user-' + item._id, title: '新用户注册', name: item.username, time: new Date(item.createdAt)
    })),
    ...(clothing.value?.list || []).map(item => ({
      id: 'clothing-' + item._id, title: '服装入库', name: item.itemNumber, time: new Date(item.createdAt)
    })),
    ...(files.value?.list || []).map(item => ({
      id: 'file-' + item.path, title: '我的文件上传', name: item.filename, time: new Date(item.uploadTime)
    }))
  ]
  return events.filter(event => Number.isFinite(event.time.getTime()))
    .sort((a, b) => b.time - a.time)
    .slice(0, 6)
})

async function loadStats() {
  if (loading.value) return
  loading.value = true
  failed.value = []
  const sources = [
    { label: '用户', request: getUserList, target: users },
    { label: '服装', request: findClothing, target: clothing },
    { label: '文件', request: getFileList, target: files }
  ]
  try {
    await Promise.all(sources.map(async ({ label, request, target }) => {
      try {
        const response = await request({ page: 1, limit: 6 })
        if (response.code !== 200 || !response.data) throw new Error(label)
        target.value = response.data
      } catch {
        target.value = undefined
        failed.value.push(label)
      }
    }))
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)
</script>

<style lang="scss" scoped>
.dashboard-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 16px;

  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;

    h2 {
      margin: 0;
      font-size: clamp(26px, 4vw, 40px);
      letter-spacing: -0.5px;
    }
  }

  .el-row {
    row-gap: 16px;
  }

  .el-alert {
    margin-bottom: 16px;
  }

  .el-timeline {
    padding-left: 6px;
    overflow-wrap: anywhere;

    h4, p {
      margin: 0 0 4px;
    }
  }

  .stats-row {
    margin-bottom: 24px;

    .stat-card {
      background: transparent;
      border: none;
      box-shadow: none;

      :deep(.el-card__body) {
        padding: 0;
      }

      .stat-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 20px 6px;
        background: rgba(255, 255, 255, 0.8);
        backdrop-filter: saturate(180%) blur(20px);
        border-radius: 18px;
        border: 0.5px solid rgba(0, 0, 0, 0.1);
        transition:
          transform 0.3s ease,
          box-shadow 0.3s ease;

        &:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        }

        .stat-icon {
          width: 64px;
          height: 64px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          color: #fff;
          margin-bottom: 16px;

          &.user-icon {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }

          &.clothing-icon {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          }

          &.upload-icon {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
          }

          &.size-icon {
            background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
          }
        }

        .stat-info {
          flex: 1;
          overflow-wrap: anywhere;
          max-width: 100%;

          .stat-value {
            font-size: clamp(20px, 3vw, 32px);
            font-weight: 600;
            color: #1d1d1f;
            margin-bottom: 8px;
            letter-spacing: -0.5px;
          }

          .stat-label {
            font-size: 14px;
            color: #86868b;
            font-weight: 400;
          }
        }
      }
    }
  }

  .content-row {
    .el-card {
      background: rgba(255, 255, 255, 0.8);
      backdrop-filter: saturate(180%) blur(20px);
      border: 0.5px solid rgba(0, 0, 0, 0.1);
      border-radius: 18px;
      box-shadow: none;

      :deep(.el-card__header) {
        border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);
        padding: 20px 24px;
      }

      :deep(.el-card__body) {
        padding: 24px;
      }
    }

    .card-header {
      font-weight: 600;
      font-size: 24px;
      color: #1d1d1f;
      letter-spacing: -0.3px;
    }

    .quick-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;

      .el-button {
        flex: 1;
        min-width: 110px;
        margin: 0;
        height: 44px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 400;
        border: 0.5px solid rgba(0, 0, 0, 0.1);
        transition: all 0.3s ease;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
      }
    }
  }
}
</style>
