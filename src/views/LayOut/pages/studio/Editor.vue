<template>
  <main v-loading="busy" class="studio">
    <header>
      <div class="top">
        <router-link to="/admin/pages" aria-label="返回我的页面"
          ><el-icon><ArrowLeft /></el-icon
        ></router-link>
        <div class="title">
          <b>{{ page.name === 'home' ? '首页' : page.name }}</b>
          <small>{{
            dirty ? '未保存' : hasDraft ? '草稿已保存' : page.isPublished ? '已发布' : '未发布'
          }}</small>
        </div>
        <button v-if="ready" @click="commit('preview')">预览</button>
        <button v-if="ready" class="publish" @click="commit('publish')">发布</button>
      </div>
    </header>
    <el-result v-if="!ready && !busy" title="无法打开页面"
      ><template #extra><el-button @click="load">重试</el-button></template></el-result
    >
    <div v-if="ready" class="editor" :inert="busy">
      <div v-if="panel && !moving && !mouseDrag" class="veil" @click="panel = ''"></div>
      <aside
        v-if="panel === 'add'"
        :class="{ moving: moving || mouseDrag }"
        @keydown.esc="panel = ''"
      >
        <div class="sheet-title">
          添加组件
          <button aria-label="关闭" class="close" @click="panel = ''">
            <el-icon><Close /></el-icon>
          </button>
        </div>
        <template v-if="schema.inlineTypes">
          <p>轻点添加，或按住拖到页面中。</p>
          <div class="palette">
            <button
              v-for="item in available"
              :key="item.kind"
              class="tool"
              :data-kind="item.kind"
              draggable="true"
              @pointerdown="beginTouch($event, { kind: item.kind })"
              @dragstart="start($event, { kind: item.kind })"
              @dragend="endDrag"
              @click="tap(() => addInline(item.kind))"
            >
              <el-icon><component :is="icons[item.icon]" /></el-icon>{{ item.label }}
            </button>
          </div>
        </template>
        <h3>组件库 <router-link to="/admin/page-components">管理 ↗</router-link></h3>

        <button
          v-for="item in selectable"
          :key="item._id"
          class="tile"
          draggable="true"
          :disabled="!item.isActive"
          @pointerdown="beginTouch($event, { item })"
          @dragstart="start($event, { item })"
          @dragend="endDrag"
          @click="tap(() => insert(item))"
        >
          <small>{{ DISPLAY_TYPE_CONFIG[item.displayType]?.label }}</small
          >{{ item.name }} {{ item.isActive ? '＋' : '（停用）' }}
        </button>
        <p v-if="!selectable.length">可在组件库创建轮播图、宫格和视频组件。</p>
        <h3>已发布文章 <router-link to="/admin/content">写文章 ↗</router-link></h3>
        <button
          v-for="article in articles"
          :key="article._id"
          class="tile"
          draggable="true"
          @pointerdown="beginTouch($event, { article })"
          @dragstart="start($event, { article })"
          @dragend="endDrag"
          @click="tap(() => addArticle(article))"
        >
          {{ article.title }} ＋
        </button>
        <p v-if="!articles.length">先发布文章，就能直接拖入页面。</p>
      </aside>
      <div class="dock" v-if="!panel">
        <button @click="load" aria-label="重新加载">
          <el-icon><RefreshRight /></el-icon>
        </button>
        <button class="add" @click="panel = 'add'">
          <el-icon><Plus /></el-icon>添加组件
        </button>
        <button class="save" @click="commit('save')">保存草稿</button>
      </div>
      <div v-if="moving" class="ghost" :style="{ top: touchY + 'px' }">{{ moving }}</div>
      <section class="stage">
        <div class="stage-title">
          <h1>编辑页面</h1>
          <small>{{ blocks.length }} 个组件</small>
        </div>
        <p>按住左侧手柄上下拖动，轻点内容编辑。</p>
        <div
          class="phone"
          ref="canvas"
          @dragover.prevent="target = blocks.length"
          @drop.prevent="drop(blocks.length)"
        >
          <div
            v-for="(block, i) in blocks"
            :key="block.key"
            class="block"
            :class="{ selected: i === index, before: target === i }"
            @dragover.stop.prevent="target = position($event, i)"
            @drop.stop.prevent="drop(position($event, i))"
            @click="editBlock(i)"
          >
            <div
              class="bar"
              draggable="true"
              @dragstart="start($event, { from: i })"
              @dragend="endDrag"
            >
              <span class="handle" @pointerdown="beginTouch($event, { from: i })" @click.stop>
                <svg
                  width="18"
                  height="20"
                  viewBox="0 0 18 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle
                    v-for="n in 6"
                    :key="n"
                    :cx="n % 2 ? 6 : 12"
                    :cy="4 + Math.floor((n - 1) / 2) * 6"
                    r="1.4"
                  />
                </svg>
                {{ i + 1 }} · {{ source(block)?.name || '组件已失效' }}
              </span>
              <button aria-label="上移" :disabled="!i" @click.stop="move(i, i - 1)">
                <el-icon><ArrowUp /></el-icon>
              </button>
              <button
                aria-label="下移"
                :disabled="i === blocks.length - 1"
                @click.stop="move(i, i + 1)"
              >
                <el-icon><ArrowDown /></el-icon>
              </button>
              <button aria-label="编辑组件" @click.stop="editBlock(i)">
                <el-icon><Edit /></el-icon>
              </button>
            </div>
            <div class="sample" inert v-if="visible(block)">
              <DynamicComponentRenderer canvas :components="[render(block)]" />
            </div>
            <p v-else>
              {{
                block.enabled
                  ? block.inline
                    ? '点击设置组件内容'
                    : '素材缺失、组件停用或文章未发布'
                  : '已隐藏'
              }}
            </p>
          </div>
          <div @click="panel = 'add'" class="drop" :class="{ before: target === blocks.length }">
            <el-icon><Plus /></el-icon>{{ blocks.length ? '拖到这里添加' : '添加第一个组件' }}
          </div>
        </div>
      </section>
      <aside v-if="panel === 'edit'" @keydown.esc="panel = ''">
        <div class="sheet-title">
          {{ source(current)?.name || '组件设置' }} <button @click="panel = ''">完成</button>
        </div>
        <p v-if="!current">点击画布里的组件进行设置。</p>
        <template v-else>
          <label>显示组件 <el-switch v-model="current.enabled" /></label>
          <BlockInput
            v-if="current.inline"
            :key="current.key"
            :value="current.inline"
            @uploading="v => (busy = v)"
          />
          <label v-if="!current.inline && kind === 'markdown'"
            >文章
            <select v-model="current.contentId">
              <option v-if="source(current)?.items.length" :value="undefined">使用原文件</option>
              <option v-for="a in articles" :key="a._id" :value="a._id">{{ a.title }}</option>
            </select>
          </label>
          <label v-if="['carousel', 'video'].includes(kind)"
            >自动播放
            <el-switch
              :model-value="current.props.autoplay ?? true"
              @change="v => (current.props.autoplay = v)"
            />
          </label>
          <p v-if="kind === 'video'">
            填写视频标题后，在预览和发布页滚动即可看到全屏缩放效果。建议使用 2 至 6 个字。
          </p>
          <label v-if="kind === 'scroll-snap'"
            >宽度
            <select v-model="current.props.widthMode">
              <option value="wide">宽</option>
              <option value="narrow">窄</option>
            </select>
          </label>
          <label v-for="field in fields" :key="field.key"
            >{{ field.label }}
            <el-input-number
              :min="field.min"
              :max="field.max"
              :precision="0"
              :model-value="current[field.group][field.key]"
              @update:model-value="v => setNumber(field, v)"
            />
          </label>
          <label
            >背景色
            <el-color-picker
              :model-value="current.style.backgroundColor"
              @change="color => setColor(color)"
          /></label>
          <div class="actions">
            <el-button @click="duplicate">复制</el-button>
            <el-button type="danger" plain @click="remove">移除</el-button>
          </div>
        </template>
      </aside>
    </div>
    <el-dialog
      v-model="preview"
      title="手机预览"
      width="min(480px,100vw)"
      top="4vh"
      destroy-on-close
    >
      <div class="result" data-video-scroll>
        <DynamicComponentRenderer :components="previewItems" /><el-empty
          v-if="!previewItems.length"
          description="没有可见组件"
        />
      </div>
    </el-dialog>
    <el-dialog v-model="published" title="已发布" width="min(450px,95vw)">
      <a :href="getPageUrl(page)" target="_blank" rel="noopener">打开公开页面 ↗</a>
      <el-button @click="copy">复制链接</el-button>
    </el-dialog>
  </main>
</template>

<script setup>
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Close,
  RefreshRight,
  Edit
} from '@element-plus/icons-vue'
import {
  Picture,
  EditPen,
  Film,
  VideoPlay,
  Grid,
  List,
  Postcard,
  Document,
  Switch,
  Refresh,
  Top,
  Bottom
} from '@element-plus/icons-vue'
import { palette, definition, filled } from '@/config/inlineBlocks'
import BlockInput from './BlockInput.vue'
const icons = {
  Picture,
  EditPen,
  Film,
  VideoPlay,
  Grid,
  List,
  Postcard,
  Document,
  Switch,
  Refresh,
  Top,
  Bottom
}
const available = computed(() =>
  palette.filter(item => schema.value.inlineTypes.includes(item.kind))
)
const target = ref(-1)
const mouseDrag = ref(false)
const panel = ref(''),
  canvas = ref(),
  moving = ref(''),
  touchY = ref(0)
let suppressUntil = 0,
  cancelPointer
function tap(action) {
  if (performance.now() > suppressUntil) action()
}
function editBlock(i) {
  tap(() => {
    index.value = i
    panel.value = 'edit'
  })
}
function beginTouch(event, data) {
  if (event.pointerType === 'mouse' || !event.isPrimary || busy.value) return
  cancelPointer?.()
  const element = event.currentTarget
  const startY = event.clientY
  let frame
  element.setPointerCapture(event.pointerId)
  const update = () => {
    const y = touchY.value
    const speed = y < 158 ? -9 : y > window.innerHeight - 80 ? 9 : 0
    if (speed) window.scrollBy(0, speed)
    const nodes = Array.from(canvas.value?.querySelectorAll('.block') || [])
    const at = nodes.findIndex(n => {
      const r = n.getBoundingClientRect()
      return y < r.top + r.height / 2
    })
    target.value = at === -1 ? nodes.length : at
    frame = requestAnimationFrame(update)
  }
  const movePointer = e => {
    touchY.value = e.clientY
    if (moving.value || Math.abs(startY - e.clientY) < 7) return
    drag = data
    moving.value =
      definition(data.kind)?.label ||
      data.item?.name ||
      data.article?.title ||
      source(blocks.value[data.from])?.name ||
      '移动组件'
    update()
  }
  function finish(e) {
    element.removeEventListener('pointermove', movePointer)
    element.removeEventListener('pointerup', finish)
    element.removeEventListener('lostpointercapture', finish)
    cancelAnimationFrame(frame)
    cancelPointer = null
    if (!moving.value) return
    suppressUntil = performance.now() + 350
    moving.value = ''
    if (e?.type === 'pointerup') drop(target.value)
    else endDrag()
  }
  cancelPointer = finish
  element.addEventListener('pointermove', movePointer)
  element.addEventListener('pointerup', finish)
  element.addEventListener('lostpointercapture', finish)
}
onBeforeUnmount(() => cancelPointer?.())

import { layout, loadLibrary, content } from '@/api/studio'
import { createPageComponent } from '@/api/pageComponent'
import { getFullPageUrl, getPageUrl } from '@/utils/pageUtils'
import { DISPLAY_TYPE_CONFIG } from '@/config/displayType'
import DynamicComponentRenderer from '@/views/home/components/DynamicComponentRenderer.vue'

const id = useRoute().params.id
const page = ref({}),
  schema = ref({}),
  library = ref([]),
  articles = ref([]),
  blocks = ref([])
const busy = ref(false),
  ready = ref(false),
  preview = ref(false),
  published = ref(false),
  previewItems = ref([])
const index = ref(0),
  revision = ref(0),
  hasDraft = ref(false),
  baseline = ref('[]')
let drag = null,
  serial = 0
const selectable = computed(() =>
  library.value.filter(item => item.displayType !== 'markdown' || item.items.length)
)
const current = computed(() => blocks.value[index.value])
const source = block =>
  block?.inline
    ? {
        name: definition(block.inline.kind)?.label,
        displayType: block.inline.kind,
        inline: block.inline,
        isActive: true,
        items: []
      }
    : library.value.find(c => c._id === block?.componentId)
const kind = computed(() => source(current.value)?.displayType)
const articleFor = block => articles.value.find(a => a._id === block.contentId)
const articleBodies = ref({})
watch(
  () => blocks.value.map(block => block.contentId),
  ids => {
    const cache = articleBodies.value
    for (const articleId of new Set(ids.filter(Boolean))) {
      if (articleId in cache) continue
      cache[articleId] = null
      content('publicDetail', { id: articleId, ownerId: page.value.ownerId })
        .then(article => {
          cache[articleId] = article
        })
        .catch(error => {
          delete cache[articleId]
          ElMessage.error(error.message)
        })
    }
  }
)
function visible(block) {
  if (block.inline) return block.enabled && filled(block.inline)
  const item = source(block)
  return (
    block.enabled &&
    item?.isActive &&
    (block.contentId
      ? articleFor(block)
      : item.items.length || ['header', 'footer'].includes(item.displayType))
  )
}
function render(block) {
  const item = source(block)
  return {
    ...item,
    instanceId: block.key,
    style: block.style,
    props: block.props,
    widthMode: block.props.widthMode || item.widthMode,
    content: articleBodies.value[block.contentId] || articleFor(block)
  }
}
const labels = {
  columns: '列数',
  interval: '间隔 (ms)',
  height: '高度',
  paddingX: '左右内边距',
  paddingY: '上下内边距',
  marginTop: '顶部间距',
  borderRadius: '圆角'
}
const fields = computed(() =>
  Object.entries(schema.value.fields || {}).flatMap(([path, rule]) => {
    const [group, key] = path.split('.')
    if (
      !labels[key] ||
      (key === 'columns' && kind.value !== 'grid') ||
      (key === 'interval' && kind.value !== 'carousel')
    )
      return []
    return [{ group, key, label: labels[key], ...rule }]
  })
)
function setNumber(field, v) {
  if (v == null) delete current.value[field.group][field.key]
  else current.value[field.group][field.key] = v
}
function setColor(color) {
  if (color) current.value.style.backgroundColor = color
  else delete current.value.style.backgroundColor
}
const serialize = () => JSON.stringify(blocks.value.map(({ key, ...block }) => block))
const dirty = computed(() => serialize() !== baseline.value)
const leave = () => !dirty.value || window.confirm('丢弃尚未保存的页面修改？')
onBeforeRouteLeave(leave)
function unload(event) {
  if (dirty.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}
onMounted(() => {
  window.addEventListener('beforeunload', unload)
  load()
})
onUnmounted(() => window.removeEventListener('beforeunload', unload))
function accept(data) {
  blocks.value = data.blocks.map(block => ({
    props: {},
    style: {},
    enabled: true,
    ...block,
    key: ++serial
  }))
  revision.value = data.revision
  baseline.value = serialize()
}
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
function load() {
  if (!leave()) return
  return run(async () => {
    const [draft, rules, items] = await Promise.all([
      layout('draft', { id }),
      layout('schema'),
      loadLibrary('/components')
    ])
    const doc = draft.page
    articles.value = await loadLibrary('/public/articles', { ownerId: doc.ownerId })
    articleBodies.value = {}
    library.value = items
    schema.value = rules
    page.value = doc
    hasDraft.value = draft.hasDraft
    accept(draft)
    index.value = 0
    ready.value = true
  })
}
function addInline(kind, at = blocks.value.length) {
  if (blocks.value.length >= schema.value.maxBlocks) return ElMessage.warning('已达组件数量上限')
  const defaults = {
    text: '在这里写下你的文字',
    header: '我的站点',
    footer: '感谢来访',
    markdown: '## 我的文章\n\n在这里写下正文。'
  }
  const props =
    kind === 'grid'
      ? { columns: 2 }
      : kind === 'video'
        ? { autoplay: true }
        : kind === 'scroll-snap'
          ? { widthMode: 'wide' }
          : {}
  const style =
    kind === 'text' ? { paddingX: 16, paddingY: 12 } : kind === 'video' ? { height: 240 } : {}
  blocks.value.splice(at, 0, {
    inline: { kind, text: defaults[kind] || '', files: [] },
    props,
    style,
    enabled: true,
    key: ++serial
  })
  index.value = at
  panel.value = 'edit'
  nextTick(() => document.querySelector('.phone .selected')?.scrollIntoView({ block: 'nearest' }))
}
function insert(item, at = blocks.value.length, contentId) {
  if (blocks.value.length >= schema.value.maxBlocks) return ElMessage.warning('已达组件数量上限')
  blocks.value.splice(at, 0, {
    componentId: item._id,
    enabled: true,
    props: {},
    style: {},
    contentId,
    key: ++serial
  })
  index.value = at
  panel.value = ''
}
function addArticle(article, at) {
  return run(async () => {
    let item = library.value.find(
      c => c.displayType === 'markdown' && c.isActive && !c.items.length
    )
    if (!item) {
      const name =
        '文章正文' + (library.value.some(c => c.name === '文章正文') ? '-' + Date.now() : '')
      item = (await createPageComponent({ name, displayType: 'markdown', items: [] })).data
      library.value.push(item)
    }
    insert(item, at, article._id)
  })
}
function position(event, i) {
  const rect = event.currentTarget.getBoundingClientRect()
  return i + Number(event.clientY >= rect.top + rect.height / 2)
}
function endDrag() {
  mouseDrag.value = false
  moving.value = ''
  drag = null
  target.value = -1
}
function start(event, data) {
  if (moving.value) {
    event.preventDefault()
    return
  }
  drag = data
  mouseDrag.value = true
  event.dataTransfer.setData('text/plain', 'page-block')
}
function drop(at) {
  const data = drag
  endDrag()
  if (!data) return
  if (data.kind) return addInline(data.kind, at)
  if (data.item) insert(data.item, at)
  else if (data.article) addArticle(data.article, at)
  else move(data.from, data.from < at ? at - 1 : at)
}
function move(from, to) {
  const [item] = blocks.value.splice(from, 1)
  index.value = Math.min(to, blocks.value.length)
  blocks.value.splice(index.value, 0, item)
}
function duplicate() {
  if (blocks.value.length >= schema.value.maxBlocks) return ElMessage.warning('已达组件数量上限')
  const clone = JSON.parse(JSON.stringify(current.value))
  delete clone._id
  clone.key = ++serial
  blocks.value.splice(index.value + 1, 0, clone)
  index.value++
  panel.value = ''
}
function remove() {
  panel.value = ''
  blocks.value.splice(index.value, 1)
  index.value = Math.max(0, Math.min(index.value, blocks.value.length - 1))
}
function commit(action) {
  if (action === 'publish') {
    const empty = blocks.value.findIndex(b => b.enabled && b.inline && !filled(b.inline))
    if (empty !== -1) {
      index.value = empty
      return ElMessage.warning('请填写或隐藏第 ' + (empty + 1) + ' 个组件')
    }
  }
  if (action === 'publish' && !page.value.isActive)
    return ElMessage.warning('请先在我的页面中启用该页面')
  if (
    action === 'publish' &&
    !blocks.value.some(visible) &&
    !window.confirm('没有可见组件，仍要发布空白页面？')
  )
    return
  return run(async () => {
    if (action !== 'preview' || dirty.value) {
      const saved = await layout('saveDraft', {
        id,
        revision: revision.value,
        blocks: JSON.parse(serialize())
      })
      accept(saved)
      hasDraft.value = true
    }
    if (action === 'save') ElMessage.success('草稿已保存')
    if (action === 'preview') {
      previewItems.value = (await layout('preview', { id })).componentIds
      preview.value = true
    }
    if (action === 'publish') {
      const result = await layout('publish', { id, revision: revision.value })
      revision.value = result.revision
      page.value.isPublished = true
      hasDraft.value = false
      published.value = true
    }
  })
}
async function copy() {
  try {
    await navigator.clipboard.writeText(getFullPageUrl(page.value))
    ElMessage.success('链接已复制')
  } catch {
    window.prompt('复制页面链接', getFullPageUrl(page.value))
  }
}
</script>

<style scoped>
.studio {
  --blue: #0066cc;
  --secondary: #6e6e73;
  --mist: #f5f5f7;
  --el-color-primary: #0071e3;
  color: #1d1d1f;
  background: var(--mist);
  min-height: 100vh;
  font-family: var(--app-font-family);
  font-size: 15px;
}
button:not(.el-button),
a {
  font: inherit;
  letter-spacing: inherit;
  color: var(--blue);
  text-decoration: none;
}
button:not(.el-button) {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  appearance: none;
  border: 0;
  background: none;
  padding: 0;
}
button:disabled {
  opacity: 0.25;
  cursor: default;
}
button:not(:disabled):active {
  opacity: 0.65;
}
header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: #fffc;
  backdrop-filter: saturate(180%) blur(22px);
  border-bottom: 1px solid #00000012;
}
.top,
.bar,
.dock,
.sheet-title,
h3,
label,
.stage-title,
.actions {
  display: flex;
  align-items: center;
}
.top {
  max-width: 480px;
  gap: 18px;
  margin: auto;
  padding: 10px 18px 10px 10px;
}
.top a {
  width: 32px;
  height: 40px;
  display: grid;
  place-items: center;
  font-size: 21px;
}
.title {
  flex: 1;
  min-width: 0;
}
.title b {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 17px;
  line-height: 1.3;
}
.title small {
  display: block;
  font-size: 11px;
  color: var(--secondary);
}
.top button {
  min-height: 36px;
  font-size: 14px;
}
.top button.publish {
  background: #0071e3;
  color: white;
  border-radius: 22px;
  padding: 0 17px;
}
.editor {
  max-width: 480px;
  margin: auto;
  padding: 30px 16px calc(126px + env(safe-area-inset-bottom));
}
.stage-title {
  align-items: baseline;
  justify-content: space-between;
  padding: 0 5px;
}
h1 {
  color: inherit;
  font-size: 32px;
  letter-spacing: -0.035em;
  font-weight: 650;
  line-height: 1.2;
}
.stage-title small,
.stage p,
aside p {
  color: var(--secondary);
  font-size: 13px;
}
.stage > p {
  padding: 6px 5px 16px;
}
.block {
  margin-bottom: 18px;
  background: #fff;
  border-radius: 22px;
  overflow: hidden;
  scroll-margin-top: 90px;
  box-shadow: 0 2px 8px #00000004;
}
.bar {
  padding: 0 6px 0 12px;
  min-height: 46px;
  color: #535357;
}
.handle {
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 7px;
  align-items: center;
  font-size: 13px;
  font-weight: 500;
  cursor: grab;
  height: 46px;
  overflow: hidden;
  white-space: nowrap;
}
.handle svg {
  flex-shrink: 0;
  color: #97979d;
}
.handle,
.tool,
.tile {
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.bar button {
  height: 42px;
  width: 36px;
  font-size: 16px;
  color: #505055;
}
.bar button:last-child {
  color: var(--blue);
  font-size: 18px;
}
.sample {
  pointer-events: none;
  max-height: 560px;
  overflow: hidden;
  margin: 0 6px 6px;
  border-radius: 16px;
}
.block > p,
.drop {
  padding: 32px 14px;
  text-align: center;
  color: var(--secondary);
}
.drop {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  font-size: 14px;
  cursor: pointer;
  border: 1px dashed #c6c6ca;
  border-radius: 20px;
  padding: 20px;
}
.drop:only-child {
  min-height: 42vh;
  background: #fff;
  color: var(--blue);
  border: 0;
}
.before {
  box-shadow: 0 -4px 0 #0071e3;
}
.dock {
  position: fixed;
  z-index: 25;
  bottom: calc(14px + env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  width: min(calc(100% - 32px), 390px);
  background: #ffffffed;
  border: 1px solid #fff;
  border-radius: 44px;
  backdrop-filter: blur(24px) saturate(180%);
  box-shadow:
    0 6px 28px #0000001a,
    0 0 0 0.5px #0001;
  justify-content: space-between;
  padding: 7px 14px 7px 7px;
}
.dock button {
  height: 44px;
  font-size: 14px;
}
.dock button:first-child {
  width: 44px;
  color: #1d1d1f;
  font-size: 20px;
}
.dock button.add {
  background: #0071e3;
  color: white;
  font-size: 15px;
  font-weight: 500;
  padding: 0 20px;
  border-radius: 24px;
}
.ghost {
  position: fixed;
  left: 50%;
  transform: translate(-50%, -120%);
  z-index: 60;
  background: #1d1d1f;
  color: white;
  padding: 11px 22px;
  border-radius: 24px;
  pointer-events: none;
  max-width: 75%;
  overflow: hidden;
  white-space: nowrap;
}
.veil {
  position: fixed;
  inset: 0;
  z-index: 41;
  background: #0004;
}
aside {
  position: fixed;
  z-index: 42;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  background: #fff;
  border-radius: 28px 28px 0 0;
  padding: 0 20px calc(26px + env(safe-area-inset-bottom));
  width: min(100%, 480px);
  max-height: 72vh;
  max-height: 72dvh;
  overflow: auto;
  overscroll-behavior: contain;
}
aside.moving {
  opacity: 0;
  pointer-events: none;
}
.sheet-title {
  position: sticky;
  top: 0;
  background: #fffffff5;
  backdrop-filter: blur(15px);
  justify-content: space-between;
  padding: 23px 0 9px;
  z-index: 5;
  font-size: 23px;
  letter-spacing: -0.03em;
  font-weight: 600;
}
.sheet-title:before {
  content: '';
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 8px;
  width: 36px;
  height: 4px;
  background: #d2d2d7;
}
.sheet-title button {
  font-size: 16px;
  min-height: 32px;
}
.sheet-title button.close {
  background: #eeeef0;
  color: #57575c;
  width: 32px;
  border-radius: 50%;
}
h3 {
  font-weight: 600;
  font-size: 18px;
  color: inherit;
  justify-content: space-between;
  margin: 26px 0 8px;
}
h3 a {
  font-size: 14px;
  font-weight: 400;
}
.palette {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px 8px;
  margin: 18px 0 25px;
}
.palette .tool {
  flex-direction: column;
  color: #1d1d1f;
  font-size: 12px;
  gap: 7px;
  cursor: grab;
}
.tool .el-icon {
  font-size: 24px;
  color: #0066cc;
  background: #f5f5f7;
  border-radius: 17px;
  width: 100%;
  height: 54px;
}
.tool:active .el-icon {
  background: #e1edff;
}
aside button.tile {
  display: flex;
  width: 100%;
  padding: 12px 0;
  gap: 8px;
  justify-content: flex-start;
  text-align: left;
  cursor: grab;
  overflow-wrap: anywhere;
  color: #1d1d1f;
  border-bottom: 1px solid #e8e8ed;
}
.tile small {
  color: var(--secondary);
}
label {
  justify-content: space-between;
  gap: 10px;
  min-height: 54px;
  font-size: 15px;
  border-bottom: 1px solid #e8e8ed;
}
select {
  max-width: 52%;
  border: 0;
  color: var(--blue);
  font: inherit;
  background: var(--mist);
  border-radius: 10px;
  padding: 6px;
}
.actions {
  justify-content: space-between;
  margin-top: 20px;
}
aside :deep(.el-textarea__inner) {
  background: #f5f5f7;
  box-shadow: none;
  border-radius: 14px;
  padding: 14px;
  font-size: 16px;
  line-height: 1.55;
  resize: none;
  color: #1d1d1f;
  margin: 12px 0;
}
aside :deep(.el-textarea__inner:focus) {
  box-shadow: inset 0 0 0 1.5px #0071e3;
}
aside :deep(.el-input-number) {
  width: 138px;
  --el-input-height: 36px;
}
aside :deep(.el-input-number .el-input__wrapper) {
  background: var(--mist);
  box-shadow: none;
}
aside :deep(.el-input-number .el-input__inner) {
  font-size: 16px;
  color: #1d1d1f;
}
aside :deep(.el-input-number__increase),
aside :deep(.el-input-number__decrease) {
  background: var(--mist);
  color: var(--blue);
  border-color: #dedee3;
}
.actions .el-button:not(.el-button--danger) {
  background: var(--mist);
  color: var(--blue);
  border: 0;
}
.actions .el-button--danger {
  border: 0;
  background: #fff2f1;
  color: #c22319;
}
.actions .el-button {
  border-radius: 22px;
  padding: 0 24px;
  height: 40px;
}
.result {
  --video-viewport: 76vh;
  --video-viewport: 76dvh;
  max-height: var(--video-viewport);
  overscroll-behavior: contain;
  overflow: auto;
}
.studio :deep(.el-dialog) {
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 8px 30px #0001;
}
.studio :deep(.el-dialog__body > a) {
  margin-right: 18px;
}
@media (max-width: 355px) {
  .editor {
    padding-inline: 10px;
  }
  .dock button.add {
    padding: 0 12px;
  }
  aside {
    padding-inline: 14px;
  }
  .palette .tool {
    font-size: 11px;
  }
}
</style>
