<template>
  <div v-loading="loading" class="home-container">
    <SiteNavigation v-if="navigation" :navigation="navigation" />
    <div v-if="componentsList.some(c=>c.instanceId)" class="published-page">
      <DynamicComponentRenderer :components="componentsList"/>
    </div>
    <div v-else-if="componentsList.length > 0" class="page-components-container">
      <template v-if="headerComponents.length">
        <Header
          v-for="component in headerComponents"
          :key="component._id || component.name"
          :items="getComponentItemsData(component)"
          :link="component.link"
        />
      </template>

      <div class="home">
        <DynamicComponentRenderer :components="contentComponents" />
      </div>

      <template v-if="footerComponents.length">
        <Footer
          v-for="component in footerComponents"
          :key="component._id || component.name"
          :items="getComponentItemsData(component)"
          :link="component.link"
        />
      </template>
      <Footer v-else />
    </div>
  </div>
</template>

<script setup name="Home">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteNavigation from './components/SiteNavigation.vue'
import Header from '@/views/home/components/Header.vue'
import Footer from '@/views/home/components/Footer.vue'
import DynamicComponentRenderer from '@/views/home/components/DynamicComponentRenderer.vue'
import { getPublicPageById } from '@/api/page'
import { DEFAULT_DISPLAY_TYPE } from '@/config/displayType'
import { usePageComponents, getComponentItemsData } from '@/composables/usePageComponents'

const DEFAULT_PAGE_ID = 'home'

// 路由实例
const route = useRoute()
const router = useRouter()

// 存储组件列表
const navigation = ref(null)
let requestNumber = 0
const componentsList = ref([])
const loading = ref(false)

// 使用 composable 获取组件过滤器和工具函数
const { headerComponents, footerComponents, contentComponents } = usePageComponents(componentsList)

// 兼容旧站点默认品牌名；自定义站点名称保持不变。
const brandName = value => typeof value === 'string'
  ? value.replace(/^ootd(?=$|\s测试环境$|\sRebellion$|\sdiary$)/i, 'wulalaluo')
  : value

// 加载页面组件数据
const loadPageComponents = async pageId => {
  if (!pageId) {
    // 缺少页面ID，跳转到404
    router.replace('/404')
    return
  }

  const number = ++requestNumber
  loading.value = true
  try {
    const response = await getPublicPageById(
      pageId,
      route.query.ownerId
    )
    if (number !== requestNumber) return
    if (response && response.code === 200 && response.data) {
      const { site, name } = response.data
      const nav = response.data.navigation
      navigation.value = nav ? { ...nav, name: brandName(nav.name) } : null
      if (navigation.value) {
        document.title = name === 'home' || name === nav.name ? navigation.value.name : name + ' · ' + navigation.value.name
        window.scrollTo(0, 0)
      }
      if (!navigation.value && site?.siteName) document.title = name === 'home' ? brandName(site.siteName) : name + ' · ' + brandName(site.siteName)
      componentsList.value = (response.data.componentIds || []).map(component => ({
        ...component,
        _id: component._id?.toString() || component._id,
        name: component.name || '',
        displayType: component.displayType || DEFAULT_DISPLAY_TYPE,
        order: component.order ?? 0,
        isActive: component.isActive !== false,
        items: Array.isArray(component.items) ? component.items : [],
        widthMode: component.widthMode || 'wide',
        link:
          component.link && typeof component.link === 'string' && component.link.trim()
            ? component.link.trim()
            : ''
      }))
    } else {
      // 页面未找到，跳转到404页面
      // 根目录（home）如果未找到，也跳转到404
      console.log(`页面 "${pageId}" 未找到，跳转到404页面`)
      loading.value = false
      router.replace('/404')
      return
    }
  } catch (err) {
    if (number !== requestNumber) return
    // 加载失败，跳转到404页面
    console.log(`加载页面 "${pageId}" 失败，跳转到404页面:`, err)
    loading.value = false
    router.replace('/404')
    return
  } finally {
    if (number === requestNumber) loading.value = false
  }
}

watch(
  () => [route.name, route.params.pageId, route.query.ownerId],
  ([name, pageId]) => {
    if (name === 'Home') loadPageComponents(DEFAULT_PAGE_ID)
    if (name === 'DynamicPage') loadPageComponents(pageId)
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.published-page {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  width: 100%;
  overflow-x: clip;
}
.home-container {
  min-height: calc(100vh - 200px);
  margin: 0 auto;
}

.home {
  margin: 0 auto;
}

.page-components-container {
  width: 100%;
}
</style>
