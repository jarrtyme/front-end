import { useRouter } from 'vue-router'
import { handleItemClick } from '@/utils/linkHandler'

export function useMediaLink(props) {
  const router = useRouter()
  const isClickable = item => Boolean(item?.link?.trim() || props.link?.trim())
  const follow = item => handleItemClick(item, props.link, router)

  function linkAttributes(item) {
    if (!isClickable(item)) return {}
    return {
      role: 'link',
      tabindex: 0,
      onKeydown(event) {
        if (event.key !== 'Enter' || event.target !== event.currentTarget) return
        event.preventDefault()
        follow(item)
      },
      onClick: () => follow(item)
    }
  }

  return { isClickable, handleItemClick: follow, linkAttributes }
}
