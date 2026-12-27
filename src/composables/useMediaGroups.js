import { ref } from 'vue'
import { getMediaGroups } from '@/api/mediaGroups'
import { useListLoader } from '@/composables/useListLoader'

export function useMediaGroups() {
  const groups = ref([])
  const groupLoading = ref(false)
  const loadGroups = useListLoader(groupLoading, getMediaGroups, list => { groups.value = list })
  const groupName = id => groups.value.find(group => group._id === id)?.name || '未分组'
  return { groups, groupLoading, loadGroups, groupName }
}
