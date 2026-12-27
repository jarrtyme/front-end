<template>
  <main v-loading="busy && panel !== 'edit'" class="studio">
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
        <button v-if="ready" @click="openSettings">页面设置</button>
        <button v-if="ready" @click="previewItems = blocks.filter(visible).map(render); preview = true">预览</button>
        <button v-if="ready" class="publish" @click="commit('publish')">发布</button>
      </div>
    </header>
    <el-result v-if="!ready && !busy" title="无法打开页面"
      ><template #extra><el-button @click="load">重试</el-button></template></el-result
    >
    <div v-if="ready" class="editor" :inert="busy && panel !== 'edit'">
      <div v-if="panel === 'add' && !moving && !mouseDrag" class="veil" @click="panel = ''"></div>
      <aside
        v-if="panel === 'add'"
        class="picker"
        role="dialog"
        aria-modal="true"
        aria-label="添加组件"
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
          <div class="picker-tools">
            <input v-model.trim="query" type="search" placeholder="搜索组件" aria-label="搜索组件" />
            <button v-if="schema.inlineTypes.includes('jump')" class="collection" @click="addCollection">
              插入产品展示页布局
            </button>
          </div>
          <nav class="categories" aria-label="组件分类">
            <button v-for="name in [...Object.keys(groups), '全部']" :key="name"
              :aria-pressed="!query && category === name" @click="category = name; query = ''">{{ name }}</button>
          </nav>
          <p v-if="!available.length">没有匹配的组件</p>
          <div class="palette">
            <article v-for="item in available" :key="item.kind" class="preview-card"
              draggable="true" @dragstart="start($event, { kind: item.kind })" @dragend="endDrag">
              <div class="show-example">
                <button class="preview-trigger" @click="sample = item" :aria-label="'预览' + item.label"></button>
                <BlockPreview :block="exampleBlock(item.kind)" :files="sampleFiles" />
                <strong>{{ item.label }}</strong>
                <span>{{ descriptions[item.kind] }}</span>
              </div>
              <button class="add-example" @click="tap(() => addInline(item.kind))">
                <el-icon><Plus /></el-icon>添加
              </button>
              <span class="grip" aria-label="拖动组件" @pointerdown="beginTouch($event, { kind: item.kind })">⠿</span>
            </article>
          </div>
        </template>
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
        <div class="devices">
          <button v-for="(_, name) in devices" :key="name" :aria-pressed="device === name" @click="device = name">
            {{ name }}
          </button>
        </div>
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
            <div class="sample" :class="{ linked: block.destination && !block.props.hideButton }" v-if="visible(block)">
              <DynamicComponentRenderer canvas :components="[render(block)]" @move="Object.assign(block.props, $event)" />
            </div>
            <div v-else-if="block.enabled && block.inline" class="media-placeholder">
              <strong>{{ block.inline.text.split('\n')[0] }}</strong>
              <span>{{ block.inline.kind === 'video' ? '点击选择视频' : '点击选择素材' }}</span>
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
      <el-dialog
        :model-value="panel === 'edit'"
        :title="source(current)?.name || '组件设置'"
        class="block-settings"
        width="min(96vw, 1240px)"
        append-to-body
        destroy-on-close
        :close-on-click-modal="false"
        :before-close="closeComponent"
        @update:model-value="value => { if (!value && panel === 'edit') panel = '' }"
      >
        <div v-if="current" v-loading="busy" class="settings-grid">
          <div class="edit-tabs" role="group" aria-label="组件编辑">
            <button :aria-pressed="!previewOnly" @click="previewOnly = false">编辑</button>
            <button :aria-pressed="previewOnly" @click="previewOnly = true">预览</button>
          </div>
          <section class="live-panel" :class="{ 'mobile-hidden': !previewOnly }">
            <div class="preview-toolbar">
              <h3>实时预览</h3>
              <div class="devices" role="group" aria-label="预览尺寸">
                <button v-for="(_, name) in devices" :key="name"
                  :aria-pressed="liveDevice === name" @click="liveDevice = name">{{ name }}</button>
              </div>
            </div>
            <div ref="liveFrame" class="live-frame" tabindex="0" aria-label="当前组件预览"
              @click.capture="guardPreview">
              <div v-if="liveBlock" class="live-page" :style="liveSize">
                <DynamicComponentRenderer
                  canvas
                  :components="[liveBlock]"
                  :preview-sections="liveSections"
                  @move="Object.assign(current.props, $event)"
                />
              </div>
              <div v-else class="live-empty">
                {{ current.inline && !definition(current.inline.kind)?.textOnly ? '选择素材后即可预览' : '添加内容后即可预览' }}
              </div>
            </div>
            <p v-if="!current.enabled">此组件已隐藏，发布时不会显示。</p>
            <p v-else-if="kind === 'video'">滚动缩放效果可在整页预览中查看。</p>
          </section>
          <div class="settings-form" :class="{ 'mobile-hidden': previewOnly }">
          <section class="content-settings">
            <h3>内容</h3>
          <label v-if="current.inline?.kind === 'split'">
            图片位置
            <select :value="current.inline.imagePosition || 'left'" @change="current.inline.imagePosition = $event.target.value">
              <option value="left">左侧</option>
              <option value="right">右侧</option>
            </select>
          </label>
          <BlockInput
            v-if="current.inline"
            :key="current.key"
            :value="current.inline" :pages="destinations"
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
          </section>
          <section class="options">
            <h3>显示与布局</h3>
          <label>显示组件 <el-switch v-model="current.enabled" /></label>
          <label v-if="current.inline">显示组件名称
            <el-switch v-model="current.props.showTitle" />
          </label>
          <label v-if="kind === 'scroll-snap'"
            >宽度
            <select v-model="current.props.widthMode">
              <option value="wide">宽</option>
              <option value="narrow">窄</option>
            </select>
          </label>
          <div class="layout-values">
            <label v-for="field in fields" :key="field.key" class="number-row">
              <span>{{ field.label }} <small v-if="field.group === 'style'">px</small></span>
              <el-input-number
                :min="field.min"
                :max="field.max"
                :precision="0"
                :step="field.key === 'interval' ? 500 : 1"
                :aria-label="field.label"
                :model-value="current[field.group][field.key] ?? field.fallback"
                @update:model-value="v => setNumber(field, v)"
              />
            </label>
          </div>
          <p v-if="fields.some(field => field.key === 'height')" class="height-note">
            {{ kind === 'video' ? '高度为 0 或留空时，视频铺满视口。滚动缩放时始终铺满视口。' : '高度为 0 时自动适应内容。' }}
          </p>
          <label class="color-row">
            背景色
            <span class="color-value">
              {{ current.style.backgroundColor || '透明' }}
              <el-color-picker
                :model-value="current.style.backgroundColor"
                aria-label="背景色"
                @change="setColor"
              />
            </span>
          </label>
          <div class="link-settings">
            <label>
              {{ current.inline && !definition(kind)?.single && !definition(kind)?.textOnly ? "统一跳转" : "跳转方式" }}
              <select :value="linkMode" @change="changeLink($event.target.value)">
                <option value="">不跳转</option>
                <option value="page">我的页面</option>
                <option value="external">外部网页</option>
              </select>
            </label>
            <label v-if="linkMode === 'page'">目标页面
              <select v-model="current.destination">
                <option value="" disabled>请选择已发布且启用的页面</option>
                <option v-for="target in destinations" :key="target._id" :value="target._id">{{ target.name }}</option>
              </select>
            </label>
            <el-input v-if="linkMode === 'external'" v-model.trim="current.destination"
              placeholder="https://example.com" maxlength="2048" aria-label="外部网页地址" />
            <template v-if="linkMode">
              <label>显示跳转按钮
                <el-switch :model-value="!current.props.hideButton" @change="current.props.hideButton = !$event" />
              </label>
              <template v-if="!current.props.hideButton">
                <el-input v-model.trim="current.props.buttonText" maxlength="24" placeholder="查看详情" aria-label="按钮文字" />
                <label>按钮颜色
                  <select v-model="current.props.buttonTheme">
                    <option :value="undefined">蓝色</option>
                    <option value="light">白色</option>
                    <option value="dark">黑色</option>
                  </select>
                </label>
                <p>可在预览中拖动按钮，或用滑块精确定位。</p>
                <label v-for="axis in ['X', 'Y']" :key="axis">
                  {{ axis === 'X' ? '横向' : '纵向' }}位置 (%)
                  <el-slider :model-value="current.props['button' + axis] ?? (axis === 'X' ? 50 : 80)"
                    @update:model-value="current.props['button' + axis] = $event" />
                </label>
              </template>
            </template>
          </div>
          </section>
          </div>
        </div>
        <template #footer>
          <el-button class="remove-block" type="danger" plain :disabled="busy" @click="remove">移除</el-button>
          <el-button :disabled="busy" @click="duplicate">复制</el-button>
          <el-button type="primary" :disabled="busy" @click="panel = ''">完成</el-button>
        </template>
      </el-dialog>
    </div>
    <el-dialog :model-value="!!sample" :title="sample?.label" width="min(900px,94vw)"
      append-to-body @close="sample = null">
      <template v-if="sample">
        <BlockPreview :block="exampleBlock(sample.kind)" :files="sampleFiles" large />
        <p class="sample-note">{{ descriptions[sample.kind] }}。预览素材仅供参考，添加后可自行选择。</p>
      </template>
      <template #footer>
        <el-button @click="sample = null">返回组件库</el-button>
        <el-button type="primary" @click="addInline(sample.kind); sample = null">添加组件</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="settingsVisible" title="页面设置" width="min(440px, 94vw)" :before-close="closeSettings">
      <el-form label-position="top">
        <el-form-item label="页面名称" required>
          <el-input v-model="settings.name" />
        </el-form-item>
        <el-form-item label="页面描述">
          <el-input v-model="settings.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="settings.order" :min="0" :precision="0" />
        </el-form-item>
        <el-form-item label="启用页面">
          <el-switch v-model="settings.isActive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="busy" @click="settingsVisible = false">取消</el-button>
        <el-button type="primary" :loading="busy" @click="saveSettings">保存设置</el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="preview"
      title="页面预览"
      width="min(1480px,100vw)"
      destroy-on-close
    >
      <div class="devices">
          <button v-for="(_, name) in devices" :key="name" :aria-pressed="device === name" @click="device = name">
            {{ name }}
          </button>
        </div>
      <div class="result" data-video-scroll>
        <div class="preview-page">
        <DynamicComponentRenderer :components="previewItems" /><el-empty
          v-if="!previewItems.length"
          description="没有可见组件"
        />
        </div>
      </div>
    </el-dialog>
    <el-dialog v-model="published" title="页面已发布" width="min(480px,95vw)">
      <el-input readonly :model-value="getFullPageUrl(page)" aria-label="公开页面链接" @focus="$event.target.select()" />
      <template #footer>
        <el-button @click="copy">复制链接</el-button>
        <el-button tag="a" type="primary" :href="getPageUrl(page)" target="_blank" rel="noopener">
          打开公开页面 ↗
        </el-button>
      </template>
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
import { palette, definition, filled } from '@/config/inlineBlocks'
import BlockInput from './BlockInput.vue'
import BlockPreview from './BlockPreview.vue'
import { getFileList } from '@/api/upload'

const groups = {
  常用: ['spotlight', 'split', 'scroll-snap', 'headline', 'video', 'mosaic', 'metrics', 'explore'],
  图像: ['image', 'grid', 'list', 'carousel', 'seamless', 'mosaic', 'video'],
  图文: ['spotlight', 'split', 'detail', 'scroll-snap', 'benefits'],
  文字: ['headline', 'quote', 'text', 'markdown', 'metrics', 'explore'],
  导航: ['jump', 'header', 'footer']
}
const category = ref('常用')
const sample = ref(null)
const sampleFiles = ref([])
const descriptions = {
  spotlight: '全幅图片叠加标题', split: '图片和文字并排', 'scroll-snap': '分类筛选与横向滑动',
  headline: '渐变标题与副标题', video: '滚动时放大视频', mosaic: '突出首图的拼贴布局',
  metrics: '并排展示数字和单位', explore: '点击展开详细内容', image: '保留图片原始比例',
  grid: '等宽图片分列排列', list: '大图依次排列', carousel: '逐张切换图片',
  seamless: '连续滚动图片', detail: '每张图片配独立说明', benefits: '点击卡片打开详情',
  quote: '深色背景突出短句', text: '富文本段落', markdown: '标题、列表和链接',
  jump: '跳到本页指定组件', header: '页面顶部标题', footer: '页面底部说明'
}
const query = ref('')
const available = computed(() => {
  const keys = query.value || category.value === '全部'
    ? palette.map(item => item.kind)
    : groups[category.value]
  return keys.map(definition).filter(item => schema.value.inlineTypes.includes(item.kind) &&
    (item.label + descriptions[item.kind]).toLowerCase().includes(query.value.toLowerCase()))
})
const target = ref(-1)
const mouseDrag = ref(false)
const panel = ref(''),
  canvas = ref(),
  moving = ref(''),
  touchY = ref(0)
watch(panel, value => {
  if (value !== 'add') return
  query.value = ''
  category.value = '常用'
  if (!sampleFiles.value.length) {
    getFileList({ fileType: 'image', limit: 6 }).then(({ data }) => {
      sampleFiles.value = data.list.filter(item => item.fileType === 'image').map(item => item.path)
    }).catch(() => { sampleFiles.value = [] })
  }
  nextTick(() => document.querySelector('.picker .close')?.focus())
})
let suppressUntil = 0,
  cancelPointer
function tap(action) {
  if (performance.now() > suppressUntil) action()
}
function closeComponent(done) {
  if (!busy.value) done()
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

import { updatePage } from '@/api/page'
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
const settingsVisible = ref(false)
const settings = ref({})
function openSettings() {
  const { name, description = '', order = 0, isActive = true } = page.value
  settings.value = { name, description: description || '', order, isActive }
  settingsVisible.value = true
}
function closeSettings(done) {
  if (!busy.value) done()
}
function saveSettings() {
  const name = settings.value.name.trim()
  if (!name) return ElMessage.warning('请输入页面名称')
  return run(async () => {
    const data = { ...settings.value, name, description: settings.value.description.trim(), order: settings.value.order || 0 }
    const result = await updatePage(id, { ...data, revision: revision.value })
    if (result.code !== 200) throw new Error(result.message || '保存设置失败')
    revision.value = result.data.revision
    Object.assign(page.value, data)
    settingsVisible.value = false
    ElMessage.success('页面设置已保存')
  })
}
const viewportHeights = { 手机: 844, 平板: 1024, 电脑: 900 }
const devices = { 手机: 390, 平板: 768, 电脑: 1440 }
const device = ref('手机')
const liveDevice = ref('手机')
const previewOnly = ref(false)
const liveFrame = ref(null)
const frameWidth = ref(0)
watch(panel, value => {
  if (value === 'edit') {
    liveDevice.value = device.value
    previewOnly.value = false
  }
})
watch(liveFrame, (frame, _, cleanup) => {
  if (!frame) return
  const observer = new ResizeObserver(([entry]) => {
    frameWidth.value = entry.contentRect.width
  })
  observer.observe(frame)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })
const liveSize = computed(() => ({
  '--video-viewport': viewportHeights[liveDevice.value] + 'px',
  width: devices[liveDevice.value] + 'px',
  zoom: Math.min(1, (frameWidth.value || 390) / devices[liveDevice.value])
}))
const deviceHeight = computed(() => viewportHeights[device.value] + 'px')
const deviceWidth = computed(() => devices[device.value] + 'px')
const index = ref(0),
  revision = ref(0),
  hasDraft = ref(false),
  baseline = ref('[]')
let drag = null,
  serial = 0
const destinations = ref([])
const linkMode = computed(() => {
  const value = current.value?.destination
  if (value === undefined) return ''
  return value === '' || value.startsWith('YM_') ? 'page' : 'external'
})
function changeLink(mode) {
  if (!mode) delete current.value.destination
  else current.value.destination = mode === 'page' ? '' : 'https://'
}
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
    destination: block.destination,
    style: block.style,
    props: block.props,
    widthMode: block.props.widthMode || item.widthMode,
    content: articleBodies.value[block.contentId] || articleFor(block)
  }
}
function guardPreview(event) {
  if (event.target.closest('a[href], .back-button, .clickable, .view-button')) {
    event.preventDefault()
    event.stopPropagation()
  }
}
const liveSections = computed(() => kind.value === 'jump' ? blocks.value.filter(visible).map(render) : [])
const liveBlock = computed(() => {
  const block = current.value
  if (!block || !visible({ ...block, enabled: true })) return null
  return render(block)
})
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
      (key === 'interval' && kind.value !== 'carousel') ||
      (key === 'height' && ['jump', 'benefits', 'explore', 'scroll-snap', 'quote', 'split', 'mosaic'].includes(kind.value))
    )
      return []
    const fallback = key === 'columns' ? 3 : key === 'interval' ? 4000 : 0
    return [{ group, key, label: labels[key], fallback, ...rule }]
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
async function leave() {
  if (!dirty.value) return true
  return ElMessageBox.confirm('未保存的页面修改将丢失。', '放弃修改？', {
    confirmButtonText: '放弃修改', cancelButtonText: '继续编辑', confirmButtonClass: 'el-button--danger'
  }).then(() => true).catch(() => false)
}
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
async function load() {
  if (!await leave()) return
  return run(async () => {
    const [draft, rules, items, pages] = await Promise.all([
      layout('draft', { id }),
      layout('schema'),
      loadLibrary('/components'),
      loadLibrary('/pages', { summary: true, isPublished: true, isActive: true })
    ])
    const doc = draft.page
    articles.value = await loadLibrary('/public/articles', { ownerId: doc.ownerId })
    articleBodies.value = {}
    destinations.value = pages.filter(target => target._id !== id)
    library.value = items
    schema.value = rules
    page.value = doc
    hasDraft.value = draft.hasDraft
    accept(draft)
    index.value = 0
    ready.value = true
  })
}
function addCollection() {
  const sequence = ['jump', 'headline', 'spotlight', 'scroll-snap', 'benefits', 'split', 'explore']
  if (blocks.value.length + sequence.length > schema.value.maxBlocks) return ElMessage.warning('剩余组件位置不足')
  const start = blocks.value.length
  for (const kind of sequence) addInline(kind)
  index.value = start + 2
}

function exampleBlock(kind) {
  const examples = {
    jump: '沉浸式封面\n滑动卡片\n服务卡片\n双栏图文\n展开介绍',
    benefits: '配送方式 | 查看配送范围 | 在这里填写配送时间和费用。\n售后服务 | 查看服务说明 | 在这里填写退换流程。',
    explore: '产品特点 | 填写产品的主要亮点。\n使用场景 | 介绍适合的使用场景。',
    quote: '把每一天，过成喜欢的样子。',
    split: '轻装出发\n从城市街头走到山间小径。',
    mosaic: '',
    headline: '轻装出发\n探索城市里的每一条小路。',
    metrics: '24 小时 | 续航时间\n180 克 | 机身重量\n30 分钟 | 快速充电',
    spotlight: '山间晨光\n在第一缕阳光里出发。',
    image: '清晨的山谷',
    text: '周末去山里走走，沿着溪流一路向上，看看林间的晨光。',
    carousel: '沿途风景',
    video: '山间一日',
    grid: '精选风景',
    list: '旅行日记',
    detail: '山间小径\n沿着木栈道步行十分钟，就能看到山谷里的瀑布。',
    markdown: '## 旅行日记\n\n清晨，我们沿着溪流出发。',
    'scroll-snap': '',
    seamless: '风景集锦',
    header: '我的站点',
    footer: '感谢来访'
  }
  const settings = {
    grid: { columns: 2 },
    carousel: { autoplay: true, interval: 4000 },
    video: { autoplay: true },
    'scroll-snap': { widthMode: 'wide' }
  }
  const media = !definition(kind).textOnly
  return {
    inline: { kind, text: examples[kind], files: [] },
    props: settings[kind] || {},
    style: {
      paddingX: media ? 0 : 16,
      paddingY: media ? 0 : 12,
      marginTop: 12,
      borderRadius: media ? 16 : 0,
      height: 0
    },
    enabled: true
  }
}
function addInline(kind, at = blocks.value.length) {
  if (blocks.value.length >= schema.value.maxBlocks) return ElMessage.warning('已达组件数量上限')
  blocks.value.splice(at, 0, { ...exampleBlock(kind), key: ++serial })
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
    style: { paddingX: 0, paddingY: 0, marginTop: 12, borderRadius: 0, height: 0 },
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
  if (data.article) addArticle(data.article, at)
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
async function commit(action) {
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
    !await ElMessageBox.confirm('页面没有可见组件。', '发布空白页面？', {
      confirmButtonText: '仍要发布', cancelButtonText: '继续编辑'
    }).then(() => true).catch(() => false)
  ) return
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
    await ElMessageBox.alert(getFullPageUrl(page.value), '请手动复制链接', {
      confirmButtonText: '完成'
    }).catch(() => {})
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
  max-width: 1472px;
  gap: clamp(4px, 2vw, 18px);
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
  flex-shrink: 0;
  white-space: nowrap;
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
  max-width: 1472px;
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
.media-placeholder {
  display: grid;
  place-content: center;
  gap: 8px;
  min-height: 180px;
  background: #f5f5f7;
  text-align: center;
  color: #555;
}
.media-placeholder span {
  font-size: 14px;
  color: var(--secondary);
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
.sample.linked { max-height: none; }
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
  background: rgb(24 25 30 / 36%);
  backdrop-filter: blur(12px) saturate(120%);
}
aside {
  position: fixed;
  z-index: 42;
  left: 50%;
  background: white;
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
.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: clamp(24px, 4vw, 48px);
  color: #1d1d1f;
  font-size: 15px;
}
.settings-grid section, .settings-form { min-width: 0; }
.settings-form { display: grid; gap: 28px; }
.live-panel {
  align-self: start;
  position: sticky;
  top: 0;
}
.preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.preview-toolbar h3, .preview-toolbar .devices { margin: 0; }
.preview-toolbar .devices button { padding: 8px 14px; font-size: 14px; }
.live-frame {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  max-height: min(60dvh, 720px);
  overflow: auto;
  overscroll-behavior: contain;
  border-radius: 22px;
  background: #f5f5f7;
  outline-offset: -3px;
}
.live-page {
  background: #fff;
  overflow: clip;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
}
.live-empty { padding: 100px 16px; color: #6e6e73; }
.edit-tabs { display: none; }
.settings-grid .preview-toolbar h3 { margin: 0; }
.settings-grid h3 {
  margin: 0 0 16px;
  font-size: 21px;
  letter-spacing: -.025em;
}
.settings-grid p { color: #6e6e73; margin: 12px 0; line-height: 1.55; }
.settings-grid label {
  min-height: 44px;
  gap: 12px;
  border: 0;
  font-weight: 400;
}
.settings-grid select {
  max-width: 62%;
  min-height: 40px;
  padding-block: 8px;
  background-color: #f5f5f7;
  color: #1d1d1f;
  border-radius: 14px;
}
.settings-grid :deep(.el-slider) { max-width: 52%; margin-right: 10px; }
.options {
  align-self: start;
  padding: 24px;
  border-radius: 22px;
  background: #f5f5f7;
  container-type: inline-size;
}
.options h3 { margin-bottom: 12px; }
.options :deep(.el-switch) { --el-switch-on-color: #0071e3; }
.options select { background-color: white; }
.layout-values {
  display: grid;
  gap: 12px;
  border-top: 1px solid #dedee3;
  margin-top: 12px;
  padding-top: 18px;
}
.number-row small { margin-left: 4px; font-size: 12px; color: #77777c; }
.settings-grid .number-row { min-height: 36px; }
.settings-grid :deep(.el-input-number) {
  width: 124px;
  flex-shrink: 0;
  max-width: 52%;
  --el-input-height: 36px;
}
.settings-grid :deep(.el-input-number .el-input__wrapper) {
  min-height: 36px;
  height: 36px;
  padding: 0 32px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 2px #00000008;
}
.settings-grid :deep(.el-input-number .el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px #0071e3;
}
.settings-grid :deep(.el-input-number .el-input__inner) {
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  color: #1d1d1f;
}
.settings-grid :deep(.el-input-number__increase),
.settings-grid :deep(.el-input-number__decrease) {
  width: 32px;
  height: 34px;
  background: transparent;
  color: #0066cc;
  border: 0;
}
.settings-grid :deep(.el-input-number .is-disabled) { color: #a5a5ab; }
.settings-grid .height-note { font-size: 13px; margin: 12px 0 4px; }
.color-row { margin-top: 12px; }
.color-value { display: inline-flex; align-items: center; gap: 10px; color: #6e6e73; font-size: 14px; }
.color-value :deep(.el-color-picker__trigger) { border-radius: 10px; background: white; border: 0; }
.link-settings {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  border-top: 1px solid #dedee3;
  margin-top: 18px;
  padding-top: 16px;
}
.link-settings label {
  min-height: 40px;
}
.link-settings select {
  width: min(52%, 180px);
  min-width: 0;
  text-overflow: ellipsis;
}
.link-settings :deep(.el-input__wrapper) {
  min-height: 44px;
  padding-inline: 14px;
  border-radius: 14px;
}
.link-settings p {
  margin: 0;
  font-size: 14px;
}
@container (max-width: 260px) {
  .link-settings label:has(select) {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .link-settings select {
    width: 100%;
    max-width: 100%;
  }
}
@container (max-width: 250px) {
  .number-row small { display: none; }
  .settings-grid .number-row { gap: 6px; }
}
:global(.block-settings .el-dialog__footer .remove-block.el-button) {
  margin-inline-end: auto;
  background: #fff0ef;
  color: #bf241c;
}
:global(.block-settings .el-dialog__footer .remove-block.el-button:hover:not(.is-disabled)) {
  background: #ffe1de;
}
@media (max-width: 760px) {
  .settings-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .edit-tabs {
    display: flex;
    position: sticky;
    top: 0;
    z-index: 6;
    padding: 4px;
    gap: 4px;
    background: #f5f5f7;
    border-radius: 24px;
  }
  .edit-tabs button { flex: 1; min-height: 40px; border-radius: 22px; }
  .edit-tabs button[aria-pressed="true"] { background: #fff; box-shadow: 0 1px 5px #0001; }
  .mobile-hidden { display: none; }
  .live-panel { position: static; }
  .live-frame { max-height: 48dvh; }
  .options { padding: 18px; }
}
.devices {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-bottom: 16px;
}
.devices button {
  flex: none;
  padding: 8px 18px;
  border-radius: 20px;
  background: #eee;
}
.devices button[aria-pressed="true"] {
  background: #0071e3;
  color: white;
}
.stage {
  overflow-x: auto;
}
.phone { --video-viewport: v-bind(deviceHeight); }
.phone,
.preview-page {
  width: v-bind(deviceWidth);
  margin-inline: auto;
}
.result {
  --video-viewport: 76vh;
  --video-viewport: min(72dvh, calc(100dvh - 200px));
  max-height: var(--video-viewport);
  overscroll-behavior: contain;
  overflow: auto;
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

}

.picker {
  width: min(94vw, 1080px);
  max-height: 88dvh;
  padding: 0 clamp(20px, 3vw, 44px) 36px;
  bottom: 50%;
  transform: translate(-50%, 50%);
  border-radius: 30px;
  box-shadow: 0 24px 90px #0002;
  container-type: inline-size;
}
.picker .sheet-title {
  font-size: clamp(26px, 4cqw, 40px);
  padding: 30px 0 18px;
}
.picker .sheet-title .close { width: 40px; height: 40px }
.picker-tools { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 24px }
.picker-tools input {
  flex: 1 1 220px;
  min-width: 0;
  border: none;
  border-radius: 24px;
  background: #f5f5f7;
  padding: 12px 20px;
  font-size: 16px;
}
.picker .collection {
  color: white;
  background: #0071e3;
  border-radius: 24px;
  padding: 12px 22px;
  min-height: 46px;
}
.categories { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none }
.categories button { flex: none; padding: 10px 18px; border-radius: 24px; background: #f5f5f7 }
.categories button[aria-pressed="true"] { background: #1d1d1f; color: white }
.picker .palette {
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  gap: 18px;
}
.preview-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid #e6e6eb;
  border-radius: 20px;
  overflow: hidden;
  background: white;
  transition: box-shadow .2s, transform .2s;
}
.preview-card .show-example { position: relative; display: flex; flex-direction: column; align-items: stretch; gap: 6px; text-align: left }
.preview-trigger { position: absolute; inset: 0; z-index: 1; }
.preview-trigger:focus-visible { outline: 3px solid #0071e3; outline-offset: -4px; border-radius: 16px }
.show-example strong { font-size: 18px; margin: 10px 16px 0 }
.show-example > span { color: #666; font-size: 14px; margin: 0 16px 14px }
.preview-card .add-example { margin: auto 14px 14px; border-radius: 22px; min-height: 40px; color: #0066cc; background: #eff6ff }
.sample-note { margin-top: 16px; color: #666 }
.grip { z-index: 2; display: none; touch-action: none }
@media (hover: hover) {
  .preview-card:hover { box-shadow: 0 10px 28px #0001; transform: translateY(-3px) }
}
@media (pointer: coarse) {
  .grip { background: #ffffffdd; border-radius: 50%; display: grid; place-items: center; position: absolute; top: 0; right: 0; width: 40px; height: 40px; color: #86868b }
}
@media (max-width: 640px) {
  .picker { width: 100%; bottom: 0; transform: translateX(-50%); border-radius: 26px 26px 0 0; max-height: 92dvh; padding-bottom: calc(32px + env(safe-area-inset-bottom)) }
  .picker .palette { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px }
  .picker .collection { flex: 1 }
  .show-example strong { font-size: 16px; margin-inline: 10px }
  .show-example > span { font-size: 12px; margin-inline: 10px }
  .preview-card .add-example { margin-inline: 10px }
}
</style>
