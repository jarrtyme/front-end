import { post } from '@/utils/request'

export async function content(action, data = {}) {
  const path = action === 'publicDetail' ? '/public/articles' : '/articles'
  return (await post(path, { ...data, action: action === 'publicDetail' ? 'detail' : action })).data
}

export async function layout(action, data = {}) {
  return (await post('/pages', { ...data, action })).data
}

export async function loadLibrary(path, params = {}) {
  const items = []
  let page = 1
  for (;;) {
    const { data } = await post(path, { ...params, action: 'list', page, limit: 100 })
    const records = data.list ?? data.users
    items.push(...records)
    const totalPages = data.totalPages ?? data.pages ?? Math.ceil(data.total / 100)
    if (!records.length || !Number.isFinite(totalPages) || page >= totalPages) return items
    page++
  }
}
