<template>
  <section>
    <div class="component-editor" :class="{ compact: value.kind === 'video' }">
      <Toolbar :editor="editor" :default-config="toolbar" />
      <Editor v-model="html" :default-config="config" @onCreated="editor = $event" @onChange="updateText" />
    </div>
    <template v-if="!type.textOnly">
      <div class="tools">
        <input
          ref="input"
          type="file"
          :accept="accept"
          :multiple="!type.single"
          hidden
          @change="upload"
        />
        <span class="upload-label">上传到</span>
        <MediaGroupSelect v-model="uploadGroup" :groups="groups" target :loading="groupLoading" label="上传目标分组" />
        <el-button round type="primary" @click="input.click()">上传素材</el-button>
        <el-button round @click="open">我的素材</el-button>
      </div>
      <p v-if="!value.files.length">
        选择{{ value.kind === 'video' ? '视频' : fileType === 'image' ? '图片' : '图片或视频，可添加多项' }}
      </p>
      <div v-for="(file, i) in value.files" :key="file">
        <div class="file">
        <img v-if="isImage(file)" :src="assetUrl(file)" alt="" />
        <el-icon v-else><VideoPlay /></el-icon>
        <span :title="file">{{ file.split('/').pop() }}</span>
        <button v-if="i" @click="up(i)" aria-label="素材上移">↑</button>
        <button @click="removeFile(i)" aria-label="移除素材">×</button>
        </div>
        <el-select v-if="isImage(file) && !type.single"
          :model-value="value.imageLinks?.find(item => item.file === file)?.link"
          :aria-label="'第 ' + (i + 1) + ' 张图片链接'"
          placeholder="选择页面或输入网址，留空使用统一跳转"
          filterable allow-create clearable default-first-option
          @change="setImageLink(file, $event)">
          <el-option v-for="target in pages" :key="target._id" :label="target.name" :value="target._id" />
        </el-select>
        <details v-if="value.kind === 'scroll-snap'" class="product-fields">
          <summary>编辑第 {{ i + 1 }} 张商品卡片</summary>
          <el-input v-for="(label, field) in labels" :key="field"
            :placeholder="label" :aria-label="label"
            :model-value="value.cards?.find(card => card.file === file)?.[field]"
            @update:model-value="setField(file, field, $event)" />
        </details>
      </div>
      <el-dialog v-model="show" title="选择素材" append-to-body width="min(92vw,680px)">
        <div class="asset-filter">
          <MediaGroupSelect v-model="groupFilter" :groups="groups" :loading="groupLoading" @change="filterGroup" />
        </div>
        <div v-loading="loading" class="assets">
          <button
            v-for="asset in assets"
            :key="asset.path"
            @click="choose(asset.path)"
            :title="asset.filename"
          >
            <img v-if="isImage(asset.path)" :src="assetUrl(asset.path)" alt="" />
            <video v-else :src="assetUrl(asset.path)" muted preload="metadata" />
            <span>{{ asset.filename }}</span>
          </button>
        </div>
        <el-empty
          v-if="!loading && !assets.length"
          description="本页没有匹配的素材，可以先上传。"
        />
        <AdminPagination v-if="total > 0" variant="media" :total="total" :page-size="pageSize" :current-page="page" @current-change="changePage" @size-change="changeSize" />
      </el-dialog>
    </template>
  </section>
</template>

<script setup>
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { gradientKey } from '@/components/gradientText'
import { articleHtml } from '@/components/articleHtml'
import { VideoPlay } from '@element-plus/icons-vue'
import MediaGroupSelect from '@/components/MediaGroupSelect.vue'
import AdminPagination from '@/components/AdminPagination.vue'
import { useMediaGroups } from '@/composables/useMediaGroups'
import { useListLoader } from '@/composables/useListLoader'
import { uploadFiles, getFileList } from '@/api/upload'
import { assetUrl, definition } from '@/config/inlineBlocks'
const props = defineProps({ value: { type: Object, required: true }, pages: Array })
const emit = defineEmits(['uploading'])
const input = ref(),
  show = ref(false),
  assets = ref([]),
  loading = ref(false),
  total = ref(0),
  page = ref(1), pageSize = ref(24)
const { groups, groupLoading, loadGroups } = useMediaGroups()
const groupFilter = ref('all')
const uploadGroup = ref('ungrouped')
onMounted(loadGroups)
const type = computed(() => definition(props.value.kind))
const editor = shallowRef()
const toolbar = { toolbarKeys: ['headerSelect', 'bold', 'italic', 'underline', 'color', gradientKey, 'bgColor', 'clearStyle', 'undo', 'redo'] }
const config = {
  placeholder: type.value.hint || (props.value.kind === 'video' ? '滚动缩放标题（可选）' : '输入文字或素材说明'),
  maxLength: 12000
}
function initialHtml() {
  const { html, text, kind } = props.value
  if (html !== undefined || kind === 'markdown') return articleHtml({ html, markdown: text })
  return text.split('\n').map(line => {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    return paragraph.outerHTML
  }).join('')
}
const html = ref(initialHtml())
function updateText(instance) {
  if (!editor.value) return
  const text = instance.getText().trim()
  const content = instance.getHtml()
  if (text.length > 12000 || content.length > 80000) {
    ElMessage.warning('组件内容过长')
    instance.setHtml(initialHtml())
    return
  }
  if (content === (props.value.html ?? initialHtml())) return
  props.value.text = text
  props.value.html = content
}
onBeforeUnmount(() => editor.value?.destroy())
const fileType = computed(() => {
  if (['spotlight', 'split', 'mosaic'].includes(props.value.kind)) return 'image'
  return type.value.single ? props.value.kind : undefined
})
const accept = computed(() => fileType.value ? fileType.value + '/*' : 'image/*,video/*')
const isImage = path => path.startsWith('/uploads/images/')
const labels = {
  category: '分类，例如 外套', title: '商品名称', subtitle: '规格或副标题',
  badge: '角标，例如 新款', colors: '色点，例如 #222222,#e4cfbc',
  description: '商品介绍', price: '价格，例如 ¥699 起',
  detail: '进一步了解链接', buy: '购买链接'
}
function setField(file, field, text) {
  const cards = props.value.cards ??= []
  let card = cards.find(item => item.file === file)
  if (!card) {
    card = { file }
    cards.push(card)
  }
  card[field] = text
}
function setImageLink(file, value) {
  const links = (props.value.imageLinks || []).filter(item => item.file !== file)
  if (value?.trim()) links.push({ file, link: value.trim() })
  if (links.length) props.value.imageLinks = links
  else delete props.value.imageLinks
}
function removeFile(i) {
  const [file] = props.value.files.splice(i, 1)
  setImageLink(file, '')
  if (props.value.cards) props.value.cards = props.value.cards.filter(card => card.file !== file)
}
function up(i) {
  const list = props.value.files
  list.splice(i - 1, 0, ...list.splice(i, 1))
}
function append(paths) {
  const files = props.value.files
  if (type.value.single) files.splice(0, files.length, paths[0])
  else {
    const next = [...new Set([...files, ...paths])]
    if (next.length > 30) return ElMessage.warning('每个组件最多 30 个素材')
    files.splice(0, files.length, ...next)
  }
}
async function upload(event) {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length) return
  if (files.length + (!type.value.single ? props.value.files.length : 0) > 30)
    return ElMessage.warning('每个组件最多 30 个素材')
  if (files.some(f => !accept.value.includes(f.type.split('/')[0] + '/*')))
    return ElMessage.warning('请选择匹配的媒体类型')
  emit('uploading', true)
  try {
    const { data } = await uploadFiles(files, uploadGroup.value)
    const paths = (data.files || [data]).map(file => file.path)
    if (paths.some(p => !/^\/uploads\/(images|videos)\//.test(p))) throw new Error('文件类型不匹配')
    append(paths)
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    emit('uploading', false)
  }
}
const browse = useListLoader(loading, () => getFileList({
  page: page.value,
  limit: pageSize.value,
  fileType: fileType.value || 'media',
  groupId: groupFilter.value
}), data => {
  assets.value = data.list
  total.value = data.total
})
function filterGroup() {
  page.value = 1
  assets.value = []
  browse()
}
function changeSize(value) {
  pageSize.value = value
  filterGroup()
}
function changePage(value) {
  page.value = value
  browse()
}
function open() {
  page.value = 1
  groupFilter.value = 'all'
  show.value = true
  loadGroups()
  browse()
}
function choose(path) {
  append([path])
  show.value = false
}
</script>

<style scoped>
.component-editor {
  border: 1px solid #dedee3;
  border-radius: 18px;
  text-align: left;
}
.component-editor :deep(.w-e-bar) {
  border-bottom: 1px solid #eee;
  padding: 6px;
  border-radius: 18px 18px 0 0;
  background: #f5f5f7;
}
.component-editor :deep(.w-e-text-container) {
  height: clamp(180px, 28dvh, 340px);
}
.component-editor.compact :deep(.w-e-text-container) {
  height: 112px;
}
.component-editor:focus-within {
  border-color: #0071e3;
  box-shadow: 0 0 0 3px #0071e322;
}
.component-editor :deep(.w-e-bar-item button) {
  border-radius: 10px;
}
.component-editor :deep(.w-e-text-container [data-slate-editor]) {
  padding: 12px 18px;
}

.tools,
.file {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 18px 0;
}
.tools { flex-wrap: wrap; }
.tools .el-button {
  margin: 0;
  padding: 0 20px;
  height: 42px;
  font-size: 15px;
}
.file img {
  width: 52px;
  height: 52px;
  object-fit: cover;
  border-radius: 12px;
}
.file span,
.assets span {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  font-size: 12px;
}
button:not(.el-button) {
  border: 0;
  background: #f5f5f7;
  color: #0066cc;
  border-radius: 14px;
  cursor: pointer;
  padding: 10px;
}
 .upload-label { font-size: 13px; color: var(--el-text-color-secondary); }
.asset-filter { margin-bottom: 14px; }
.assets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
.assets img,
.assets video {
  width: 100%;
  aspect-ratio: 1.2;
  border-radius: 10px;
  object-fit: cover;
}
p {
  font-size: 14px;
  color: #6e6e73;
}
</style>

<style scoped>
.product-fields { margin: 10px 0; font-size: 13px; cursor: pointer; }
.product-fields .el-input { margin-top: 6px; }
</style>
