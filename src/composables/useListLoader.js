import { onScopeDispose } from 'vue'
import { ElMessage } from 'element-plus'

// 每个列表独立记录请求顺序，忽略旧筛选条件的结果和错误。
export function useListLoader(loading, request, apply) {
  let sequence = 0
  onScopeDispose(() => { sequence++ })

  return async function load() {
    const current = ++sequence
    loading.value = true
    try {
      const response = await request()
      if (current !== sequence) return
      if (response.code !== 200 || !response.data) throw new Error(response.message || '列表加载失败')
      apply(response.data)
    } catch (error) {
      if (current === sequence) ElMessage.error(error.message || '列表加载失败')
    } finally {
      if (current === sequence) loading.value = false
    }
  }
}
