// 服装管理相关 API
import { post } from '@/utils/request'

/**
 * 创建服装入库记录
 * @param {Object} data - 服装数据
 * @returns {Promise}
 */
export function createClothing(data) {
  return post('/clothing', { ...data, action: 'create' })
}

/**
 * 查询服装列表（支持分页和条件查询）
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.limit - 每页数量
 * @param {string} params.keyword - 货号包含匹配
 * @param {string} params.itemNumber - 货号精确匹配
 * @returns {Promise}
 */
export function findClothing(params) {
  return post('/clothing', { ...params, action: 'list' })
}

/**
 * 根据ID查询单个服装
 * @param {string} id - 服装ID
 * @returns {Promise}
 */
export function findClothingById(id) {
  return post('/clothing', { id, action: 'detail' })
}

/**
 * 更新服装信息
 * @param {string} id - 服装ID
 * @param {Object} data - 更新数据
 * @returns {Promise}
 */
export function updateClothing(id, data) {
  return post('/clothing', { ...data, id, action: 'update' })
}

/**
 * 删除服装记录
 * @param {string} id - 服装ID
 * @returns {Promise}
 */
export function removeClothing(id) {
  return post('/clothing', { id, action: 'delete' })
}

/**
 * 补货操作
 * @param {string} id - 服装ID
 * @param {number} quantity - 补货数量
 * @returns {Promise}
 */
export function restockClothing(id, quantity) {
  return post('/clothing', { quantity, id, action: 'restock' })
}

/**
 * 获取库存统计
 * @returns {Promise}
 */
export function getClothingStats() {
  return post('/clothing', { action: 'stats' })
}

/**
 * 绑定页面到服装（只能绑定一个）
 * @param {string} id - 服装ID
 * @param {string} pageId - 页面ID
 * @returns {Promise}
 */
export function bindPage(id, pageId) {
  return post('/clothing', { pageId, id, action: 'bindPage' })
}

/**
 * 解绑页面
 * @param {string} id - 服装ID
 * @returns {Promise}
 */
export function unbindPage(id) {
  return post('/clothing', { id, action: 'unbindPage' })
}

/**
 * 获取服装绑定的页面（查询接口）
 * @param {string} id - 服装ID
 * @returns {Promise}
 */
export function getBoundPage(id) {
  return post('/clothing', { id, action: 'getPage' })
}

/**
 * 获取公开的服装详情（不需要登录）
 * @param {string} id - 服装ID
 * @returns {Promise}
 */
export function getClothingPublicDetail(id) {
  return post('/public/clothing', { id, action: 'detail' })
}
