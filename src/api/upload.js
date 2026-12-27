// 文件上传和管理相关 API
import { post, upload } from '@/utils/request'

/**
 * 获取文件列表（所有文件类型，需要鉴权）
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码（默认1）
 * @param {number} params.limit - 每页数量（默认10，最大100）
 * @param {string} params.fileType - 文件类型筛选（可选：'image', 'video', 'document', 'archive', 'text', 'other', 'non-media'（图片和视频以外的文件））
 * @param {string} params.description - 描述搜索关键字（支持 | 分隔的多个关键词，如：'关键词1|关键词2'）
 * @returns {Promise}
 */
export function getFileList(params = {}) {
  return post('/uploads', { ...params, action: 'list' })
}

/**
 * 删除文件（单个）
 * @param {string} filename - 文件名（可选，如果提供filePath则不需要）
 * @param {string} filePath - 文件路径（包含分类目录，如 /uploads/images/xxx.jpg，优先使用）
 * @returns {Promise}
 */
export function deleteFile(filename = null, filePath = null) {
  return post('/uploads', { filename, filePath, action: 'delete' })
}

/**
 * 批量删除文件
 * @param {Array} files - 文件数组，每个元素包含 { filename, filePath }
 * @returns {Promise}
 */
export function deleteFiles(files) {
  return post('/uploads', { files, action: 'delete' })
}

/**
 * 统一上传接口
 * 支持多文件上传，支持所有文件类型，自动按文件类型分类存储
 * @param {FileList|File[]|File} files - 要上传的文件（单个或多个）
 * @returns {Promise}
 */
export function uploadFiles(files, groupId = null) {
  const formData = new FormData()

  // 将文件添加到 FormData（统一使用 files 字段名）
  if (files instanceof FileList) {
    Array.from(files).forEach(file => {
      formData.append('files', file)
    })
  } else if (Array.isArray(files)) {
    files.forEach(file => {
      formData.append('files', file)
    })
  } else {
    // 单个文件也使用 files 字段名，后端会自动处理
    formData.append('files', files)
  }

  // 使用统一的 upload 方法
  const url = groupId && groupId !== 'ungrouped' ? '/uploads?groupId=' + encodeURIComponent(groupId) : '/uploads'
  return upload(url, formData)
}

/**
 * 保存文件内容（用于文本文件，如 Markdown）
 * @param {string} filePath - 文件路径（相对于 /uploads 的路径，如 /uploads/texts/xxx.md）
 * @param {string} content - 文件内容
 * @returns {Promise}
 */
export function saveFileContent(filePath, content) {
  return post('/uploads', { filePath, content, action: 'saveContent' })
}
