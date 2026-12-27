<script setup>
import { computed, ref, onMounted } from 'vue'
import { loadLibrary } from '@/api/studio'
import { post } from '@/utils/request'
import { getPageUrl } from '@/utils/pageUtils'

const sites = ref([])
const pages = ref([])
const editing = ref(null)
const busy = ref(false)
const byId = computed(() => new Map(pages.value.map(page => [page._id, page])))
const used = computed(() => new Set(sites.value.filter(s => s._id !== editing.value?._id)
  .flatMap(s => s.items.map(item => item.pageId))))

async function refresh() {
  busy.value = true
  try {
    const [result, list] = await Promise.all([
      post('/sites', { action: 'list' }),
      loadLibrary('/pages', { summary: true })
    ])
    sites.value = result.data
    pages.value = list
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    busy.value = false
  }
}

function edit(site) {
  editing.value = {
    showDesktopNav: true,
    showMobileNav: true,
    mobileNavHeight: 44,
    ...(site ? JSON.parse(JSON.stringify(site)) : { name: '', items: [] })
  }
}

function add(pageId) {
  const page = byId.value.get(pageId)
  editing.value.items.push({ pageId, label: page.name === 'home' ? '首页' : page.name.slice(0, 32) })
}

function up(index) {
  const items = editing.value.items
  items.splice(index - 1, 0, ...items.splice(index, 1))
}

function live(id) {
  const page = byId.value.get(id)
  return page?.isActive && page.isPublished
}

async function save() {
  busy.value = true
  try {
    const { name, items, _id, __v, showDesktopNav, showMobileNav, mobileNavHeight } = editing.value
    await post('/sites', {
      action: 'save', id: _id, version: __v, name, items,
      showDesktopNav, showMobileNav, mobileNavHeight
    })
    editing.value = null
    await refresh()
    ElMessage.success('站点导航已保存')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    busy.value = false
  }
}

onMounted(refresh)
</script>

<template>
  <section v-loading="busy" class="sites">
    <header><h2>我的站点</h2><el-button round @click="edit()">新建站点</el-button></header>
    <p v-if="!sites.length">把已有页面加入同一站点，统一管理首页和导航。</p>
    <div v-for="site in sites" :key="site._id" class="site">
      <header>
        <strong>{{ site.name }}</strong>
        <a v-if="site.domain" :href="'https://' + site.domain" target="_blank" rel="noopener">{{ site.domain }}</a>
        <el-button text @click="edit(site)">编辑导航</el-button>
      </header>
      <div class="links">
        <template v-for="item in site.items" :key="item.pageId">
          <a v-if="live(item.pageId)" :href="getPageUrl({_id: item.pageId})" target="_blank" rel="noopener">{{ item.label }} ↗</a>
          <span v-else>{{ item.label }} · {{ byId.has(item.pageId) ? '未上线' : '已删除' }}</span>
        </template>
      </div>
    </div>
    <el-dialog :model-value="!!editing" title="站点导航" width="min(680px,94vw)" @close="editing = null">
      <template v-if="editing">
        <el-input v-model.trim="editing.name" placeholder="站点名称" maxlength="60" />
        <div class="nav-options">
          <label>桌面和平板显示导航<el-switch v-model="editing.showDesktopNav" /></label>
          <label>手机显示导航<el-switch v-model="editing.showMobileNav" /></label>
          <label v-if="editing.showMobileNav">手机导航高度
            <el-select v-model="editing.mobileNavHeight" aria-label="手机导航高度">
              <el-option v-for="height in [44, 48, 52, 56, 60, 64]" :key="height"
                :label="height + ' px'" :value="height" />
            </el-select>
          </label>
        </div>
        <p>第一项是首页。只有已发布且启用的页面会出现在公开导航中。</p>
        <div v-for="(item,index) in editing.items" :key="item.pageId" class="entry">
          <span>{{ byId.get(item.pageId)?.name || '页面已删除' }}</span>
          <el-input v-model.trim="item.label" maxlength="32" placeholder="导航名称" />
          <el-button v-if="index" text @click="up(index)">上移</el-button>
          <el-button text @click="editing.items.splice(index,1)">移除</el-button>
        </div>
        <el-select :model-value="null" placeholder="添加页面" filterable @change="add">
          <el-option v-for="page in pages" :key="page._id" :value="page._id" :label="page.name"
            :disabled="used.has(page._id) || editing.items.some(item => item.pageId === page._id)" />
        </el-select>
      </template>
      <template #footer>
        <el-button @click="editing = null">取消</el-button>
        <el-button type="primary" :loading="busy" @click="save">保存导航</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.sites { margin: 24px 0; padding: clamp(18px, 3vw, 32px); background: white; border-radius: 24px }
header,.links,.entry { display:flex; align-items:center; gap:12px; flex-wrap:wrap }
header { justify-content:space-between }
.site { border-top:1px solid #eee; padding:16px 0 }
.links { gap:24px }
.links a { color:#0066cc }
p,.links span { color:#666; margin:16px 0 }
.nav-options {
  display: grid;
  gap: 8px;
  margin-top: 16px;
  padding: 12px 16px;
  border-radius: 16px;
  background: #f5f5f7;
}
.nav-options label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 40px;
}
.nav-options .el-select { width: 112px; flex: none; }
.entry { margin:12px 0 }
.entry span { flex:1 1 120px; overflow-wrap:anywhere }
.entry .el-input { flex:1 1 140px }
.entry button { margin:0 }
</style>
