import { gradientStyle } from './textGradient'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
export function articleHtml(article) {
  const html = article.html ?? marked.parse(article.markdown || '', { breaks: true })
  const fragment = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button'],
    RETURN_DOM_FRAGMENT: true
  })
  const allowed = ['color', 'background-color', 'font-size', 'font-family', 'line-height', 'text-align', 'text-indent']
  for (const element of fragment.querySelectorAll('[style]')) {
    const styles = element.style
    for (const key of Array.from(styles)) {
      if (!allowed.includes(key) || /url\s*\(|var\s*\(/i.test(styles.getPropertyValue(key))) {
        styles.removeProperty(key)
      }
    }
  }
  for (const element of fragment.querySelectorAll('[data-text-gradient]')) {
    const gradient = gradientStyle(element.dataset.textGradient)
    if (gradient) element.style.backgroundImage = gradient
    else delete element.dataset.textGradient
  }
  const container = document.createElement('div')
  container.append(fragment)
  return container.innerHTML
}
