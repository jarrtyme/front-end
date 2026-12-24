<template>
  <section>
    <el-input
      v-if="type.textOnly || ['image', 'detail', 'video', 'spotlight'].includes(value.kind)"
      v-model="value.text"
      :placeholder="
        type.hint || (type.textOnly
          ? '输入内容'
          : value.kind === 'video'
            ? '滚动缩放标题（可选）'
            : '图片说明（可选）')
      "
      :maxlength="12000"
      type="textarea"
      :autosize="{ minRows: type.textOnly ? 4 : 2, maxRows: 10 }"
    />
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
        <el-button size="small" type="primary" @click="input.click()">上传素材</el-button>
        <el-button size="small" @click="open">我的素材</el-button>
      </div>
      <p v-if="!value.files.length">
        选择{{ value.kind === 'video' ? '视频' : type.single ? '图片' : '图片或视频，可添加多项' }}
      </p>
      <div v-for="(file, i) in value.files" :key="file" class="file">
        <img v-if="isImage(file)" :src="assetUrl(file)" alt="" />
        <el-icon v-else><VideoPlay /></el-icon>
        <span :title="file">{{ file.split('/').pop() }}</span>
        <button v-if="i" @click="up(i)" aria-label="素材上移">↑</button>
        <button @click="value.files.splice(i, 1)" aria-label="移除素材">×</button>
      </div>
      <el-dialog v-model="show" title="选择素材" append-to-body width="min(92vw,680px)">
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
        <el-pagination
          v-if="total > 24"
          layout="prev,pager,next"
          :total="total"
          :page-size="24"
          v-model:current-page="page"
          @current-change="browse"
        />
      </el-dialog>
    </template>
  </section>
</template>

<script setup>
import { VideoPlay } from '@element-plus/icons-vue'
import { uploadFiles, getFileList } from '@/api/upload'
import { assetUrl, definition } from '@/config/inlineBlocks'
const props = defineProps({ value: { type: Object, required: true } })
const emit = defineEmits(['uploading'])
const input = ref(),
  show = ref(false),
  assets = ref([]),
  loading = ref(false),
  total = ref(0),
  page = ref(1)
const type = computed(() => definition(props.value.kind))
const accept = computed(() => (type.value.single ? (props.value.kind === "spotlight" ? "image" : props.value.kind) + '/*' : 'image/*,video/*'))
const isImage = path => path.startsWith('/uploads/images/')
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
    const { data } = await uploadFiles(files)
    const paths = (data.files || [data]).map(file => file.path)
    if (paths.some(p => !/^\/uploads\/(images|videos)\//.test(p))) throw new Error('文件类型不匹配')
    append(paths)
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    emit('uploading', false)
  }
}
async function browse() {
  loading.value = true
  try {
    const { data } = await getFileList({
      page: page.value,
      limit: 24,
      fileType: type.value.single ? (props.value.kind === "spotlight" ? "image" : props.value.kind) : undefined
    })
    assets.value = data.list.filter(a => ['image', 'video'].includes(a.fileType))
    total.value = data.total
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}
function open() {
  page.value = 1
  show.value = true
  browse()
}
function choose(path) {
  append([path])
  show.value = false
}
</script>

<style scoped>
.tools,
.file {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0;
}
.tools .el-button {
  margin: 0;
}
.file img {
  width: 34px;
  height: 34px;
  object-fit: cover;
  border-radius: 6px;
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
  border-radius: 6px;
  cursor: pointer;
  padding: 6px;
}
.assets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
  max-height: 55vh;
  overflow: auto;
}
.assets img,
.assets video {
  width: 100%;
  height: 96px;
  object-fit: cover;
}
p {
  font-size: 12px;
  color: #6e6e73;
}
</style>
