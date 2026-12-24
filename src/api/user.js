// 用户管理相关 API
import { post } from '@/utils/request'

/**
 * 获取用户列表（管理员）
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.limit - 每页数量
 * @param {string} params.username - 用户名搜索
 * @param {string} params.email - 邮箱搜索
 * @returns {Promise}
 */
export function getUserList(params = {}) {
  return post('/users', { ...params, action: 'list' })
}

/**
 * 更新用户角色（管理员）
 * @param {string} userId - 用户ID
 * @param {string} role - 角色
 * @returns {Promise}
 */
export function updateUserRole(userId, role) {
  return post('/users', { role, userId, action: 'setRole' })
}

/**
 * 禁用/启用用户（管理员）
 * @param {string} userId - 用户ID
 * @param {boolean} isActive - 是否启用
 * @returns {Promise}
 */
export function updateUserStatus(userId, isActive) {
  return post('/users', { isActive, userId, action: 'setStatus' })
}

/**
 * 更新用户信息（管理员）
 * @param {string} userId - 用户ID
 * @param {Object} data - 更新数据
 * @param {string} data.username - 用户名
 * @param {string} data.email - 邮箱
 * @param {string} data.role - 角色
 * @param {number} data.vipLevel - VIP等级
 * @param {boolean} data.isActive - 是否激活
 * @returns {Promise}
 */
export function updateUser(userId, data) {
  return post('/users', { ...data, userId, action: 'update' })
}

/**
 * 删除用户（管理员）
 * @param {string} userId - 用户ID
 * @returns {Promise}
 */
export function deleteUser(userId) {
  return post('/users', { userId, action: 'delete' })
}
