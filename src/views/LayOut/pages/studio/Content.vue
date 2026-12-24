<template>
  <main v-loading="busy">
    <header>
      <h1>我的内容</h1>
      <el-button type="primary" @click="open()">写文章</el-button>
    </header>
    <el-empty v-if="!rows.length" description="发布文章后，即可将它添加到个人页面。" />
    <section v-for="row in rows" :key="row._id">
      <div>
        <b>{{ row.title }}</b
        ><small>{{ row.publishedAt ? '有已发布版本' : '草稿' }}</small>
      </div>
      <el-button @click="open(row)">编辑</el-button>
      <el-button v-if="row.publishedAt" @click="change('unpublish', row)">下线</el-button>
      <el-button type="danger" text @click="change('delete', row)">删除</el-button>
    </section>
    <el-pagination
      v-if="total > 10"
      layout="prev,pager,next"
      :total="total"
      v-model:current-page="page"
      @current-change="load"
    />
    <el-dialog
      v-model="visible"
      title="文章编辑"
      width="min(94vw, 980px)"
      :close-on-click-modal="false"
      :before-close="discard"
    >
      <div class="panels" v-loading="busy">
        <div>
          <el-input v-model="form.title" maxlength="120" placeholder="文章标题" />
          <el-input v-model="form.summary" maxlength="500" placeholder="摘要（可选）" />
          <el-input
            v-model="form.markdown"
            type="textarea"
            :rows="16"
            placeholder="用 Markdown 写正文"
            maxlength="80000"
            show-word-limit
          />
        </div>
        <div class="preview"><ArticleBody :article="form" /></div>
      </div>
      <template #footer>
        <el-button :disabled="busy" @click="save(false)">保存草稿</el-button>
        <el-button type="primary" :loading="busy" @click="save(true)">保存并发布</el-button>
      </template>
    </el-dialog>
  </main>
</template>
<script setup>
import ArticleBody from '@/components/ArticleBody.vue'
import { content } from '@/api/studio'
const rows = ref([]),
  total = ref(0),
  page = ref(1),
  busy = ref(false),
  visible = ref(false)
const form = ref({}),
  original = ref('')
async function run(fn) {
  if (busy.value) return
  busy.value = true
  try {
    await fn()
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    busy.value = false
  }
}
async function refresh() {
  const data = await content('list', { page: page.value })
  rows.value = data.list
  total.value = data.total
}
const load = () => run(refresh)
onMounted(load)
const open = row =>
  run(async () => {
    form.value = row
      ? { id: row._id, ...(await content('detail', { id: row._id })).draft }
      : { title: '', summary: '', markdown: '' }
    original.value = JSON.stringify(form.value)
    visible.value = true
  })
const dirty = computed(() => visible.value && JSON.stringify(form.value) !== original.value)
const confirmLeave = () => !dirty.value || window.confirm('丢弃尚未保存的文章修改？')
function discard(done) {
  if (!busy.value && confirmLeave()) done()
}
onBeforeRouteLeave(confirmLeave)
const save = publish =>
  run(async () => {
    if (!form.value.title.trim() || !form.value.markdown.trim())
      return ElMessage.warning('请填写标题和正文')
    const doc = await content(form.value.id ? 'update' : 'create', form.value)
    form.value.id = doc._id
    original.value = JSON.stringify(form.value)
    if (publish) await content('publish', { id: doc._id })
    visible.value = false
    ElMessage.success(publish ? '文章已发布' : '草稿已保存')
    page.value = 1
    await refresh()
  })
async function change(action, row) {
  if (
    !window.confirm(
      action === 'delete' ? '确定删除这篇文章？' : '下线后，引用这篇文章的页面将隐藏该组件。继续？'
    )
  )
    return
  await run(async () => {
    await content(action, { id: row._id })
    if (action === 'delete' && rows.value.length === 1 && page.value > 1) page.value--
    await refresh()
  })
}
</script>
<style scoped>
main {
  max-width: 1050px;
  margin: auto;
  padding: 24px;
  color: #1d1d1f;
}
header,
section {
  display: flex;
  align-items: center;
  gap: 10px;
}
header {
  justify-content: space-between;
  margin: 16px 0 24px;
}
section {
  padding: 18px;
  background: white;
  border-bottom: 1px solid #e5e5ea;
  flex-wrap: wrap;
}
section div {
  flex: 1;
  overflow-wrap: anywhere;
}
small {
  display: block;
  margin-top: 6px;
  color: #6e6e73;
}
.panels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.panels > div {
  min-width: 0;
}
.el-input {
  margin-bottom: 12px;
}
.preview {
  background: #f5f5f7;
  max-height: 480px;
  overflow: auto;
}
@media (max-width: 700px) {
  .panels {
    grid-template-columns: 1fr;
  }
  main {
    padding: 12px;
  }
}
</style>
