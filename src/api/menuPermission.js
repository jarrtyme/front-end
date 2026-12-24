import { post } from '@/utils/request'

/**
 * 获取当前用户的菜单权限
 */
export function getMyMenuPermissions() {
  return post('/me', { action: 'permissions' })
}

/**
 * 获取所有菜单项配置
 */
export function getAllMenuItems() {
  return post('/menus', { action: 'list' })
}

/**
 * 更新用户的菜单权限（仅管理员）
 * @param {string} userId - 用户ID
 * @param {Array<string>} menuPermissions - 菜单权限列表
 */
export function updateUserMenuPermissions(userId, menuPermissions, mode) {
  const payload = { menuPermissions }
  if (mode) {
    payload.mode = mode
  }
  return post('/users', { ...payload, userId, action: 'setPermissions' })
}

/**
 * 获取指定用户的菜单权限（管理员）
 * @param {string} userId - 用户ID
 */
export function getUserMenuPermissions(userId) {
  return post('/users', { userId, action: 'getPermissions' })
}

/**
 * 更新用户的VIP等级（仅管理员）
 * @param {string} userId - 用户ID
 * @param {number} vipLevel - VIP等级
 */
export function updateUserVipLevel(userId, vipLevel) {
  return post('/users', { vipLevel, userId, action: 'setVipLevel' })
}

/**
 * 创建菜单权限模板
 * @param {Object} data - 模板数据
 */
export function createMenuTemplate(data) {
  return post('/permission-templates', { ...data, action: 'create' })
}

/**
 * 获取菜单模板列表
 */
export function getMenuTemplateList() {
  return post('/permission-templates', { action: 'list' })
}

/**
 * 更新菜单模板
 * @param {string} templateId - 模板ID
 * @param {Object} data - 更新数据
 */
export function updateMenuTemplate(templateId, data) {
  return post('/permission-templates', { ...data, templateId, action: 'update' })
}

/**
 * 删除菜单模板
 * @param {string} templateId - 模板ID
 */
export function deleteMenuTemplate(templateId) {
  return post('/permission-templates', { templateId, action: 'delete' })
}

/**
 * 应用模板到多个用户
 * @param {string} templateId - 模板ID
 * @param {Array<string>} userIds - 用户ID列表
 */
export function applyMenuTemplate(templateId, userIds) {
  return post('/permission-templates', { userIds, templateId, action: 'assign' })
}
