import { articleHtml } from '@/components/articleHtml'
export const palette = [
  { kind: 'jump', label: '快捷导航', icon: 'Switch', textOnly: true, hint: '每行填写一个目标组件名称' },
  { kind: 'benefits', label: '服务卡片', icon: 'Grid', textOnly: true, hint: '每行填写标题 | 简介 | 详情' },
  { kind: 'explore', label: '展开介绍', icon: 'List', textOnly: true, hint: '每行填写标题 | 正文' },
  { kind: 'quote', label: '聚焦金句', icon: 'EditPen', textOnly: true, hint: '第一行写金句，后面写署名' },
  { kind: 'split', label: '双栏图文', icon: 'Postcard', single: true, hint: '第一行写标题，后面写介绍' },
  { kind: 'mosaic', label: '拼图画廊', icon: 'Grid', hint: '添加多张图片，首图重点展示' },
  { kind: 'headline', label: '渐变大标题', icon: 'EditPen', textOnly: true, hint: '首行写标题，后续行写介绍' },
  { kind: 'metrics', label: '参数卡片', icon: 'Grid', textOnly: true, hint: '每行一项，例如 24 小时 | 续航时间' },
  { kind: 'spotlight', label: '沉浸式封面', icon: 'Picture', single: true, hint: '首行写标题，后续行写介绍' },
  { kind: 'image', label: '单图', icon: 'Picture', single: true },
  { kind: 'text', label: '文字', icon: 'EditPen', textOnly: true },
  { kind: 'carousel', label: '轮播图', icon: 'Film' },
  { kind: 'video', label: '视频', icon: 'VideoPlay', single: true },
  { kind: 'grid', label: '宫格', icon: 'Grid' },
  { kind: 'list', label: '列表', icon: 'List' },
  { kind: 'detail', label: '图文详情', icon: 'Postcard' },
  { kind: 'markdown', label: 'Markdown', icon: 'Document', textOnly: true },
  { kind: 'scroll-snap', label: '滑动卡片', icon: 'Switch' },
  { kind: 'seamless', label: '无缝滚动', icon: 'Refresh' },
  { kind: 'header', label: '页头', icon: 'Top', textOnly: true },
  { kind: 'footer', label: '页脚', icon: 'Bottom', textOnly: true }
]
export const definition = kind => palette.find(item => item.kind === kind)
export const filled = inline =>
  definition(inline.kind)?.textOnly ? !!inline.text.trim() : !!inline.files.length
export const assetUrl = path =>
  (import.meta.env.VITE_API_PREFIX || '/api').replace(/\/$/, '') +
  path.split('/').map(encodeURIComponent).join('/')

export function richLines(html) {
  const container = document.createElement('div')
  container.innerHTML = html || ''
  return Array.from(container.children).filter(line => line.textContent.trim())
}

// 保留分隔符两侧的行内样式，包括跨字段的选区。
export function richParts(line, limit) {
  const parts = []
  const rest = line.cloneNode(true)
  while (parts.length < limit - 1) {
    const walker = document.createTreeWalker(rest, NodeFilter.SHOW_TEXT)
    let node = walker.nextNode()
    while (node && !/[|｜]/.test(node.data)) node = walker.nextNode()
    if (!node) break
    const index = node.data.search(/[|｜]/)
    const range = document.createRange()
    range.selectNodeContents(rest)
    range.setEnd(node, index)
    const part = document.createElement('span')
    part.append(range.extractContents())
    node.deleteData(0, 1)
    parts.push(part.innerHTML)
  }
  parts.push(rest.innerHTML)
  return parts
}

// 画布和访客页使用相同的数据转换规则。
export function normalizeBlock(component) {
  if (!component.inline) return component
  const { kind, text, files } = component.inline
  const html = component.inline.html === undefined ? undefined : articleHtml({ html: component.inline.html })
  const descriptions = text
    .split('\n')
    .filter(Boolean)
    .map(text => ({ text }))
  const links = new Map(component.inline.imageLinks?.map(item => [item.file, item.link]))
  const items = files.map((path, index) => ({
    link: links.get(path),
    media: {
      url: assetUrl(path),
      type: path.startsWith('/uploads/videos/') ? 'video' : 'image',
      filename: path.split('/').pop()
    },
    descriptions: index === 0 ? descriptions : []
  }))
  if (['header', 'footer'].includes(kind)) items.push({ descriptions })
  return {
    ...component,
    items,
    richHtml: html,
    displayType: kind,
    widthMode: component.props?.widthMode,
    content: kind === 'markdown' ? { html, markdown: text } : undefined
  }
}
