import { Boot, SlateEditor, SlateText } from '@wangeditor/editor'
import { defaultGradient, gradientStyle } from './textGradient'

export const gradientKey = 'gradientText'

function createPanel(editor) {
  const value = SlateEditor.marks(editor)?.gradientText
  const [angle, start, middle, end] = (gradientStyle(value) && value !== 'brand' ? value : defaultGradient).split(',')
  const panel = document.createElement('div')
  panel.className = 'gradient-panel'
  panel.innerHTML = `
    <strong>渐变文字</strong>
    <div class="gradient-colors">
      <label>起点色<input type="color"></label>
      <label>中间色<input type="color"></label>
      <label>终点色<input type="color"></label>
    </div>
    <label><input type="checkbox">使用中间色</label>
    <label>方向 <output></output><input type="range" min="0" max="360"></label>
    <div class="gradient-actions">
      <button type="button">清除渐变</button>
      <button type="button">应用</button>
    </div>`
  const [first, center, last] = panel.querySelectorAll('input[type=color]')
  const enabled = panel.querySelector('input[type=checkbox]')
  const direction = panel.querySelector('input[type=range]')
  const preview = panel.querySelector('strong')
  first.value = start
  center.value = end ? middle : '#8146bc'
  last.value = end || middle
  enabled.checked = !!end
  direction.value = angle

  function update() {
    center.disabled = !enabled.checked
    panel.querySelector('output').textContent = direction.value + '°'
    const colors = enabled.checked ? [first.value, center.value, last.value] : [first.value, last.value]
    const gradient = [direction.value, ...colors].join(',')
    preview.style.backgroundImage = gradientStyle(gradient)
    return gradient
  }
  panel.oninput = update
  update()

  const [clear, apply] = panel.querySelectorAll('button')
  function commit(gradient) {
    editor.restoreSelection()
    if (gradient) editor.addMark(gradientKey, gradient)
    else editor.removeMark(gradientKey)
    editor.hidePanelOrModal()
  }
  clear.onclick = () => commit()
  apply.onclick = () => commit(update())
  return panel
}

Boot.registerModule({
  menus: [{
    key: gradientKey,
    factory: () => ({
      title: '渐变',
      tag: 'button',
      showDropPanel: true,
      getPanelContentElem: createPanel,
      getValue: editor => SlateEditor.marks(editor)?.gradientText || '',
      isActive: editor => !!SlateEditor.marks(editor)?.gradientText,
      isDisabled: editor => !editor.selection,
      exec() {}
    })
  }],
  renderStyle(node, vnode) {
    const gradient = gradientStyle(node.gradientText)
    if (gradient) {
      vnode.data ??= {}
      vnode.data.attrs = { ...vnode.data.attrs, 'data-text-gradient': node.gradientText }
      vnode.data.style = { ...vnode.data.style, backgroundImage: gradient }
    }
    return vnode
  },
  styleToHtml(node, html) {
    return gradientStyle(node.gradientText)
      ? `<span data-text-gradient="${node.gradientText}">${html}</span>`
      : html
  },
  parseStyleHtml(element, node) {
    if (!SlateText.isText(node)) return node
    const value = element.dataset.textGradient || element.querySelector('[data-text-gradient]')?.dataset.textGradient
    if (gradientStyle(value)) node.gradientText = value
    return node
  }
})
