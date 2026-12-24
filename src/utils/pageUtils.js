export function getPageUrl(page) {
  return /^YM_[A-Z]{18}$/.test(page?._id) ? '/jok/' + page._id : null
}

export function getFullPageUrl(page) {
  const path = getPageUrl(page)
  return path ? 'https://wulalaluo.top' + path : null
}

export function isPageAccessible(page) {
  return page && page.isPublished && page.isActive
}
