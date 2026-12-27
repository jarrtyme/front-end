<template>
  <main v-loading="busy">
    <header>
      <h1>我的内容</h1>
      <el-button type="primary" @click="open()">写文章</el-button>
    </header>
    <el-empty v-if="!rows.length && !busy" description="发布文章后，即可将它添加到个人页面。" />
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
      :pager-count="5"
      :total="total"
      v-model:current-page="page"
      @current-change="load"
    />
    <el-dialog
      v-model="visible"
      title="文章编辑"
      destroy-on-close
      fullscreen
      class="article-dialog"
      :close-on-click-modal="false"
      :before-close="discard"
    >
      <div class="document" v-loading="busy">
        <RichTextEditor v-show="!preview" v-model="form.html" @uploading="busy = $event">
          <input class="title" v-model="form.title" maxlength="120" aria-label="文章标题" placeholder="文章标题" />
          <input class="summary" v-model="form.summary" maxlength="500" aria-label="摘要" placeholder="摘要（可选）" />
        </RichTextEditor>
        <div v-if="preview" class="preview"><ArticleBody :article="form" /></div>
      </div>
      <template #footer>
        <el-button :disabled="busy" @click="preview = !preview">{{ preview ? '继续编辑' : '预览' }}</el-button>
        <el-button :disabled="busy" @click="save(false)">保存草稿</el-button>
        <el-button type="primary" :loading="busy" @click="save(true)">保存并发布</el-button>
      </template>
    </el-dialog>
  </main>
</template>
<script setup>
import RichTextEditor from '@/components/RichTextEditor.vue'
import { articleHtml } from '@/components/articleHtml'
import ArticleBody from '@/components/ArticleBody.vue'
import { content } from '@/api/studio'
const preview = ref(false)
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
      : { title: '', summary: '', html: '' }
    form.value.html = articleHtml(form.value)
    delete form.value.markdown
    original.value = JSON.stringify(form.value)
    preview.value = false
    visible.value = true
  })
const dirty = computed(() => visible.value && JSON.stringify(form.value) !== original.value)
const confirmLeave = () => !dirty.value || ElMessageBox.confirm('未保存的文章修改将丢失。', '放弃修改？', {
  confirmButtonText: '放弃修改', cancelButtonText: '继续编辑', confirmButtonClass: 'el-button--danger'
}).then(() => true).catch(() => false)
async function discard(done) {
  if (!busy.value && await confirmLeave()) done()
}
onBeforeRouteLeave(confirmLeave)
const save = publish =>
  run(async () => {
    const body = new DOMParser().parseFromString(form.value.html, 'text/html').body
    if (!form.value.title.trim() || (!body.textContent.trim() && !body.querySelector('img, video')))
      return ElMessage.warning('请填写标题和正文')
    if (form.value.html.length > 80000) return ElMessage.warning("正文过长")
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
  const deleting = action === 'delete'
  const confirmed = await ElMessageBox.confirm(
    deleting ? row.title : '下线后，引用这篇文章的页面将隐藏该组件。',
    deleting ? '删除文章？' : '下线文章？',
    { confirmButtonText: deleting ? '删除' : '下线', cancelButtonText: '取消',
      confirmButtonClass: deleting ? 'el-button--danger' : '' }
  ).then(() => true).catch(() => false)
  if (!confirmed) return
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
:global(.article-dialog.el-dialog) {
  display: flex;
  flex-direction: column;
  padding: 0;
}
:global(.article-dialog .el-dialog__header),
:global(.article-dialog .el-dialog__footer) {
  padding: 18px 24px;
}
:global(.article-dialog .el-dialog__body) {
  flex: 1;
  min-height: 0;
}
.document, .preview {
  height: 100%;
  overflow: auto;
}
.title, .summary {
  display: block;
  width: 100%;
  border: none;
  outline: none;
  color: #202530;
  font-size: 16px;
  padding: 10px 0;
}
.title {
  font-size: clamp(28px, 4vw, 42px);
  font-weight: 600;
}
.summary {
  border-bottom: 1px solid #e4e7ec;
  margin-bottom: 22px;
}
.title:focus-visible, .summary:focus-visible {
  box-shadow: 0 2px #0071e3;
}
@media (max-width: 560px) {
  main { padding: 16px; }
  section { padding: 16px 0; }
  section div { flex-basis: 100%; }
  section .el-button { margin: 0; }
  :global(.article-dialog .el-dialog__footer) {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px;
  }
  :global(.article-dialog .el-dialog__footer .el-button) {
    margin: 0;
    padding-inline: 12px;
  }
}
</style>
