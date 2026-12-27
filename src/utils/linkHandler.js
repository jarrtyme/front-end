/**
 * 链接处理工具函数
 * 用于统一处理内部路由和外部链接的跳转
 */

/**
 * 判断是否为外部链接
 * @param {string} url - 链接地址
 * @returns {boolean} 是否为外部链接
 */
export function isExternalLink(url) {
  if (!url || typeof url !== 'string') return false
  return /^https?:\/\//i.test(url.trim())
}

/**
 * 处理链接点击
 * @param {string} link - 链接地址
 * @param {Object} router - Vue Router 实例
 */
export function handleLinkClick(link, router) {
  if (!link || typeof link !== 'string') return

  const trimmedLink = link.trim()
  if (!trimmedLink) return

  if (isExternalLink(trimmedLink)) {
    // 外部链接，新窗口打开
    window.location.href = trimmedLink
  } else {
    // 内部路由
    try {
      router.push(trimmedLink)
    } catch (error) {
      console.error('路由跳转失败:', error)
    }
  }
}

/**
 * 处理 item 点击
 * 优先使用素材链接，留空时使用组件链接
 * @param {Object} item - 数据项对象
 * @param {string} link - 组件级别的链接（可选）
 * @param {Object} router - Vue Router 实例
 */
export function handleItemClick(item, link, router) {
  if (!item) return

  const itemLink =
    item.link && typeof item.link === 'string' && item.link.trim() ? item.link.trim() : ''
  const componentLink = link && typeof link === 'string' && link.trim() ? link.trim() : ''

  handleLinkClick(itemLink || componentLink, router)
}
