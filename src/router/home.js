/**
 * 首页相关路由配置
 */

const homeRoutes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/home/Home.vue'),
    meta: {
      keepAlive: true,
      title: 'ootd diary',
      requiresAuth: false // 首页不需要登录
    }
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('@/views/About.vue'),
    meta: {
      keepAlive: true,
      title: '关于我们',
      requiresAuth: false
    }
  },
  {
    // 404 页面 - 固定路由
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: {
      keepAlive: false,
      title: '404 - 页面未找到',
      requiresAuth: false
    }
  },
  {
    path: '/jok/:pageId(YM_[A-Z]{18})',
    sensitive: true,
    name: 'DynamicPage',
    component: () => import('@/views/home/Home.vue'),
    meta: {
      keepAlive: false,
      requiresAuth: false // 公开页面，不需要登录
    }
  },
  {
    // 404 页面 - 捕获所有未匹配的路由（多级路径）
    path: '/:pathMatch(.*)*',
    name: 'NotFoundCatchAll',
    component: () => import('@/views/NotFound.vue'),
    meta: {
      keepAlive: false,
      title: '404 - 页面未找到',
      requiresAuth: false
    }
  }
]

export default homeRoutes
