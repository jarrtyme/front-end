import { post } from '@/utils/request'

const action = (action, data = {}) => post('/uploads', { action, ...data })
export const getMediaGroups = () => action('groupList')
export const createMediaGroup = name => action('groupCreate', { name })
export const renameMediaGroup = (id, name) => action('groupRename', { id, name })
export const deleteMediaGroup = id => action('groupDelete', { id })
export const moveMediaGroup = (paths, groupId) => action('groupMove', { paths, groupId })
