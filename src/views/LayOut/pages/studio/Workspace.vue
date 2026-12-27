<template>
  <main class="workspace" v-loading="busy">
    <section class="hero">
      <div>
        <small v-if="site.siteName && !['我的站点', '后台管理系统'].includes(site.siteName)">{{
          user.userName
        }}</small>
        <h1>
          {{
            site.siteName && !['我的站点', '后台管理系统'].includes(site.siteName)
              ? site.siteName
              : user.userName + ' 的主页'
          }}
        </h1>
        <p>
          {{
            site.siteDescription === '这是一个功能完善的后台管理系统' ? '' : site.siteDescription
          }}
        </p>
        <div class="actions">
          <button class="primary" @click="create">新建页面</button>
          <a
            v-if="home?.isPublished && home.isActive"
            :href="getPageUrl(home)"
            target="_blank"
            rel="noopener"
            >访问首页 ›</a
          >
          <button v-else @click="home ? edit(home) : createHome()">
            {{ home ? '搭建首页' : '创建首页' }} ›
          </button>
        </div>
      </div>
      <div class="art" aria-hidden="true">
        <div class="device">
          <div class="glass"><i /></div>
        </div>
      </div>
    </section>
    <nav>
      <router-link v-for="entry in entries" :key="entry.path" :to="'/admin/' + entry.path">
        <strong>{{ entry.total ?? '—' }}</strong
        >{{ entry.label }}
      </router-link>
    </nav>
    <SiteManager />
    <section class="pages">
      <header>
        <h2>我的页面</h2>
        <router-link to="/admin/pages">查看全部 ›</router-link>
      </header>
      <el-empty v-if="!pages.length && !busy" description="创建第一个页面，添加文章、图片或视频。">
        <el-button type="primary" @click="createHome">创建首页</el-button>
      </el-empty>
      <div v-for="page in pages" :key="page._id" class="row">
        <div>
          <b>{{ page.name === 'home' ? '首页' : page.name }}</b
          ><small>{{ page.count }} 个组件</small>
        </div>
        <span class="state">{{
          !page.isActive ? '已停用' : page.isPublished ? '已发布' : '未发布'
        }}</span>
        <button class="edit" @click="edit(page)">搭建页面</button>
      </div>
    </section>
  </main>
</template>

<script setup>
import SiteManager from './SiteManager.vue'
import { createPage } from '@/api/page'
import { getPageUrl } from '@/utils/pageUtils'
import { post } from '@/utils/request'
const router = useRouter()
const user = useUserStore()
const busy = ref(false)
const site = ref({})
const pages = ref([])
const home = ref()
const entries = ref([
  { label: '页面', path: 'pages' },
  { label: '内容', path: 'content' },
  { label: '素材', path: 'upload' }
])
const edit = page => router.push({ name: 'PageStudio', params: { id: page._id } })
async function createPageNamed(name) {
  busy.value = true
  try {
    await edit((await createPage({ name })).data)
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    busy.value = false
  }
}
const createHome = () => createPageNamed('home')
async function create() {
  const result = await ElMessageBox.prompt('输入页面名称，首页使用 home', '新建页面', {
    inputValidator: v => (!!v?.trim() && v.trim().length <= 100) || '请输入 1 至 100 个字符'
  }).catch(() => null)
  if (result) await createPageNamed(result.value.trim())
}
onMounted(async () => {
  busy.value = true
  try {
    const { data } = await post('/me', { action: 'profile', workspace: true })
    const { workspace } = data
    user.setMenuPermissions(data.menuPermissions)
    site.value = workspace
    home.value = workspace.home
    pages.value = workspace.pages
    for (const entry of entries.value) entry.total = workspace.totals[entry.path]
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    busy.value = false
  }
})
</script>

<style scoped>
.workspace {
  color: #1d1d1f;
  background: white;
  padding-bottom: 70px;
}
.hero {
  text-align: center;
  background: linear-gradient(180deg, #fff 6%, #f5f5f7 100%);
  padding: 40px 0 0;
  overflow: hidden;
}
.hero > div:first-child {
  padding: 0 22px;
  overflow-wrap: anywhere;
}
.hero small {
  font-size: 15px;
  font-weight: 600;
  color: #6e6e73;
}
h1 {
  font-size: clamp(38px, 8vw, 60px);
  font-weight: 650;
  letter-spacing: -0.035em;
  line-height: 1.14;
  margin: 8px auto 12px;
  color: inherit;
}
.hero p {
  font-size: clamp(16px, 3.5vw, 21px);
  color: #515154;
  line-height: 1.5;
  text-wrap: balance;
}
.actions,
header,
.row {
  display: flex;
  align-items: center;
  gap: 14px;
}
.actions {
  flex-wrap: wrap;
  justify-content: center;
  gap: 22px;
  margin: 22px 0 30px;
}
button,
a {
  color: #0066cc;
  cursor: pointer;
  font: inherit;
  text-decoration: none;
  border: 0;
  background: none;
}
.actions .primary {
  background: #0071e3;
  color: white;
  border-radius: 32px;
  padding: 11px 22px;
  font-size: 15px;
}
.art {
  height: clamp(166px, 42vw, 240px);
  margin: 0 auto;
  position: relative;
}
.device {
  position: relative;
  margin: auto;
  width: clamp(248px, 68vw, 392px);
  aspect-ratio: 0.49;
  padding: 3px;
  border-radius: 18% / 9%;
  background: linear-gradient(
    117deg,
    #898c99 0%,
    #e7e8f0 5%,
    #565963 11%,
    #bebfc3 20%,
    #383943 35%,
    #d0d3e4 58%,
    #343744 78%,
    #e0e0e4
  );
  box-shadow:
    0 0 0 1px #54545b,
    0 20px 32px #11152626;
}
.glass {
  position: relative;
  height: 100%;
  border: 7px solid #090a0e;
  border-radius: inherit;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse 83% 47% at 1% -7%,
      #080d2b 24%,
      #14317e 54%,
      #527beb 72%,
      #c5ebff 90%,
      #f3ffff 96%,
      transparent 97%
    ),
    radial-gradient(
      ellipse 82% 45% at 107% 51%,
      #020826 15%,
      #17248d 54%,
      #658fff 77%,
      #e2ffff 95%,
      transparent 96%
    ),
    linear-gradient(125deg, #07091c 12%, #96aaf8 31%, #00072b 51%);
}
.glass i {
  position: absolute;
  width: 31%;
  height: 5%;
  border-radius: 99px;
  background: black;
  top: 2.3%;
  left: 34.5%;
  box-shadow: 0 0 0 0.5px #ffffff14;
}
.glass i:after {
  content: '';
  position: absolute;
  right: 8%;
  top: 29%;
  height: 42%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 30%, #252945, #080817 65%);
}
nav,
.pages {
  max-width: 810px;
  margin: auto;
}
nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 30px 0;
  border-bottom: 1px solid #e5e5ea;
}
nav a {
  text-align: center;
  color: #6e6e73;
  font-size: 13px;
}
nav strong {
  display: block;
  color: #1d1d1f;
  font-size: 26px;
  line-height: 1.2;
  font-weight: 600;
  margin-bottom: 5px;
}
nav a + a {
  border-left: 1px solid #e5e5ea;
}
.pages {
  padding: 32px 20px;
}
header {
  justify-content: space-between;
  margin-bottom: 16px;
}
header a,
.edit {
  font-size: 14px;
}
h2 {
  font-size: 26px;
  letter-spacing: -0.02em;
  font-weight: 650;
  color: inherit;
}
.row {
  padding: 19px 18px;
  background: #f5f5f7;
  border-radius: 19px;
  margin: 10px auto;
  gap: 12px;
}
.row div {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 17px;
}
.row small,
.state {
  font-size: 12px;
  color: #6e6e73;
}
.row small {
  display: block;
  margin-top: 4px;
}
.edit {
  background: white;
  padding: 9px 14px;
  border-radius: 24px;
  font-weight: 500;
}
@media (max-width: 480px) {
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .row div { grid-column: 1 / -1; }
  nav strong { font-size: 21px; overflow-wrap: anywhere; }
}
@media (max-width: 359px) {
  .row {
    gap: 6px;
    padding: 15px 12px;
  }
  .edit {
    padding: 8px 11px;
  }
}
</style>
