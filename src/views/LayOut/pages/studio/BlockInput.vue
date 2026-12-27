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
      <ModernDialog
        v-model="show"
        title="选择素材"
        append-to-body
        width="min(780px,94vw)"
        :close-on-click-modal="false"
        :confirm-disabled="loading || !pendingFiles.length"
        :confirm-text="type.single ? '使用素材' : pendingFiles.length ? '添加 ' + pendingFiles.length + ' 项' : '添加素材'"
        @confirm="confirmSelection"
      >
        <div class="asset-filter">
          <MediaGroupSelect v-model="groupFilter" :groups="groups" :loading="groupLoading" @change="filterGroup" />
          <span>{{ total }} 个素材</span>
        </div>
        <div v-loading="loading" class="assets">
          <button
            v-for="asset in assets"
            :key="asset.path"
            type="button"
            class="asset-tile"
            :class="{ chosen: pendingFiles.includes(asset.path), existing: isExisting(asset.path) }"
            :aria-pressed="pendingFiles.includes(asset.path)"
            :disabled="isExisting(asset.path)"
            @click="toggleSelection(asset.path)"
            :title="asset.filename"
          >
            <div class="asset-thumbnail">
              <img v-if="isImage(asset.path)" :src="assetUrl(asset.path)" alt="" loading="lazy" />
              <video v-else :src="assetUrl(asset.path)" muted preload="metadata" />
              <span v-if="pendingFiles.includes(asset.path) || isExisting(asset.path)" class="asset-check">
                <el-icon><Check /></el-icon>
              </span>
            </div>
            <span class="asset-name">{{ asset.filename }}</span>
          </button>
        </div>
        <el-empty v-if="!loading && !assets.length" :image-size="78" description="此分组暂无素材" />
        <AdminPagination v-if="total > 0" variant="media" :total="total" :page-size="pageSize" :current-page="page" @current-change="changePage" @size-change="changeSize" />
      </ModernDialog>
    </template>
  </section>
</template>

<script setup>
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { gradientKey } from '@/components/gradientText'
import { articleHtml } from '@/components/articleHtml'
import { VideoPlay, Check } from '@element-plus/icons-vue'
import ModernDialog from '@/components/ModernDialog.vue'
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
const pendingFiles = ref([])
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
  pendingFiles.value = []
  show.value = true
  loadGroups()
  browse()
}
const isExisting = path => !type.value.single && props.value.files.includes(path)
function toggleSelection(path) {
  if (isExisting(path)) return
  if (type.value.single) {
    pendingFiles.value = pendingFiles.value.includes(path) ? [] : [path]
  } else if (pendingFiles.value.includes(path)) {
    pendingFiles.value = pendingFiles.value.filter(file => file !== path)
  } else {
    if (new Set([...props.value.files, ...pendingFiles.value, path]).size > 30) {
      ElMessage.warning('每个组件最多 30 个素材')
      return
    }
    pendingFiles.value = [...pendingFiles.value, path]
  }
}
function confirmSelection() {
  if (!pendingFiles.value.length || loading.value) return
  if (!type.value.single && new Set([...props.value.files, ...pendingFiles.value]).size > 30) {
    ElMessage.warning('每个组件最多 30 个素材')
    return
  }
  append(pendingFiles.value)
  pendingFiles.value = []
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
.file span {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  font-size: 12px;
}
.file button:not(.el-button) {
  border: 0;
  background: #f5f5f7;
  color: #0066cc;
  border-radius: 14px;
  cursor: pointer;
  padding: 10px;
}
.upload-label { font-size: 13px; color: var(--el-text-color-secondary); }
.asset-filter { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; justify-content: space-between; margin-bottom: 16px; }
.asset-filter > span { color: #6e6e73; font-size: 13px; }
.assets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(124px, 100%), 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.asset-tile {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 7px;
  background: #f5f5f7;
  border: 2px solid transparent;
  border-radius: 16px;
  cursor: pointer;
  text-align: left;
  color: #1d1d1f;
}
.asset-tile:not(:disabled):hover { background: #ebedf1; }
.asset-tile.chosen { border-color: #0071e3; background: #eef5ff; }
.asset-tile:focus-visible { outline: 2px solid #0071e3; outline-offset: 2px; }
.asset-tile.existing { cursor: default; }
.asset-thumbnail { position: relative; width: 100%; aspect-ratio: 1.12; overflow: hidden; border-radius: 10px; background: #e8e8ed; }
.asset-thumbnail img, .asset-thumbnail video { display: block; width: 100%; height: 100%; object-fit: cover; }
.asset-name { display: block; width: 100%; padding-inline: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.asset-check { position: absolute; right: 5px; top: 5px; display: grid; place-items: center; width: 25px; height: 25px; border-radius: 50%; background: #0071e3; color: white; border: 2px solid white; }
.asset-tile.existing .asset-check { background: #77777c; }
:deep(.el-pagination) { display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; }
@media (max-width: 420px) {
  .assets { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .asset-tile { padding: 5px; }
  .asset-filter :deep(.media-group-select) { flex: 1 1 130px; }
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
