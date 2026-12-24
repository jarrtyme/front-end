// 认证相关 API
import { post } from '@/utils/request'

/**
 * 用户注册
 * @param {Object} data - 注册数据
 * @param {string} data.username - 用户名（必填，3-20字符）
 * @param {string} data.email - 邮箱地址（必填）
 * @param {string} data.password - 密码（必填，至少6字符）
 * @param {string} data.role - 角色（可选，默认为user）
 * @returns {Promise}
 */
export function register(data) {
  return post('/users', { ...data, action: 'register' })
}

/**
 * 用户登录
 * @param {Object} data - 登录数据
 * @param {string} data.username - 用户名
 * @param {string} data.password - 密码
 * @returns {Promise}
 */
export function login(data) {
  return post('/sessions', { ...data, action: 'login' })
}

/**
 * 获取用户信息
 * @returns {Promise}
 */
export function getUserInfo() {
  return post('/me', { action: 'profile' })
}

/**
 * 验证Token
 * @returns {Promise}
 */
export function verifyToken() {
  return post('/sessions', { action: 'verify' })
}

/**
 * 更新用户信息
 * @param {Object} data - 更新数据
 * @param {string} data.username - 用户名（可选）
 * @param {string} data.email - 邮箱（可选）
 * @returns {Promise}
 */
export function updateUserInfo(data) {
  return post('/me', { ...data, action: 'update' })
}

/**
 * 修改密码
 * @param {Object} data - 密码数据
 * @param {string} data.oldPassword - 旧密码
 * @param {string} data.newPassword - 新密码（至少6个字符）
 * @returns {Promise}
 */
export function changePassword(data) {
  return post('/me', { ...data, action: 'changePassword' })
}
