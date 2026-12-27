<template>
  <div class="workspace">
    <Toolbar class="tools" :editor="editor" :default-config="toolbarConfig" />
    <div class="paper">
      <slot />
      <Editor
        v-model="html"
        :default-config="config"
        @onCreated="editor = $event"
        @keydown.capture="shortcut"
      />
    </div>
  </div>
</template>

<script setup>
import '@wangeditor/editor/dist/css/style.css'
import { SlateTransforms } from '@wangeditor/editor'
import { gradientKey } from './gradientText'
import { articleHtml } from './articleHtml'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { uploadFiles } from '@/api/upload'
import { assetUrl } from '@/config/inlineBlocks'

const html = defineModel({ type: String, required: true })
const emit = defineEmits(['uploading'])
const editor = shallowRef()
let pending = 0

function upload(type) {
  return async (file, insert) => {
    pending++
    emit('uploading', true)
    try {
      const { data } = await uploadFiles([file])
      const path = (data.files?.[0] || data).path
      if (!path?.startsWith('/uploads/' + type + 's/')) throw new Error('文件类型不匹配')
      if (type === 'image') insert(assetUrl(path), file.name, '')
      else insert(assetUrl(path))
    } catch (error) {
      ElMessage.error(error.message || '上传失败')
    } finally {
      pending--
      emit('uploading', pending > 0)
    }
  }
}

const toolbarConfig = { excludeKeys: ['fullScreen'], insertKeys: { index: 6, keys: [gradientKey] } }
const config = {
  customPaste(editor, event) {
    const clipboard = event.clipboardData
    if (!clipboard || clipboard.getData('text/html')) return true
    const text = clipboard.getData('text/plain')
    const markdown = /^(?:#{1,6} |[-*+] |\d+\. |> |```)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/m
    if (!markdown.test(text)) return true
    event.preventDefault()
    editor.dangerouslyInsertHtml(articleHtml({ markdown: text }))
    return false
  },
  placeholder: '开始写正文…',
  MENU_CONF: {
    uploadImage: { customUpload: upload('image'), maxFileSize: 20 * 1024 * 1024 },
    uploadVideo: { customUpload: upload('video'), maxFileSize: 200 * 1024 * 1024 }
  }
}

function shortcut(event) {
  if (!(event.ctrlKey || event.metaKey) || !event.altKey || event.shiftKey) return
  const type = { Digit0: 'paragraph', Digit1: 'header1', Digit2: 'header2', Digit3: 'header3' }[event.code]
  if (!type || !editor.value?.selection) return
  event.preventDefault()
  SlateTransforms.setNodes(editor.value, { type }, {
    match: node => node.type === 'paragraph' || node.type?.startsWith('header')
  })
}

onBeforeUnmount(() => editor.value?.destroy())
</script>

<style scoped>
.workspace {
  background: #f1f3f6;
  height: 100%;
  overflow: auto;
}
.tools {
  position: sticky;
  top: 0;
  z-index: 10;
  background: white;
  border-bottom: 1px solid #e0e4ea;
  padding: 6px 12px;
}
.paper {
  max-width: 880px;
  margin: 28px auto;
  padding: clamp(20px, 5vw, 64px);
  min-height: 85%;
  background: white;
  border-radius: 8px;
  box-shadow: 0 3px 18px #1527430d;
  text-align: left;
}
.paper :deep(.w-e-text-container) {
  min-height: 50vh;
  font-size: 17px;
}
.paper :deep(.w-e-scroll) {
  overflow: visible;
}
.paper :deep(.w-e-text-placeholder) {
  font-style: normal;
}
</style>
