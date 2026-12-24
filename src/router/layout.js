/**
 * 后台管理布局相关路由配置
 */

const layoutRoutes = [
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/views/LayOut/layout.vue'),
    redirect: '/admin/dashboard',
    meta: {
      title: '个人工作台',
      requiresAuth: true
    },
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/LayOut/pages/studio/Workspace.vue'),
        meta: { title: '我的站点', requiresAuth: true }
      },
      {
        path: 'content',
        name: 'MyContent',
        component: () => import('@/views/LayOut/pages/studio/Content.vue'),
        meta: { title: '我的内容', requiresAuth: true }
      },
      {
        path: 'pages/:id/edit',
        name: 'PageStudio',
        component: () => import('@/views/LayOut/pages/studio/Editor.vue'),
        meta: { title: '搭建页面', requiresAuth: true }
      },
      {
        path: 'platform',
        name: 'PlatformDashboard',
        component: () => import('@/views/LayOut/pages/dashboard/Dashboard.vue'),
        meta: {
          title: '平台概览',
          requiresAuth: true,
          adminOnly: true,
          menuKey: 'dashboard'
        }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/LayOut/pages/management/Users.vue'),
        meta: {
          title: '用户管理',
          requiresAuth: true,
          adminOnly: true,
          menuKey: 'users'
        }
      },
      {
        path: 'clothing',
        name: 'AdminClothing',
        component: () => import('@/views/LayOut/pages/management/ClotherMangement.vue'),
        meta: {
          title: '服装管理',
          requiresAuth: true,
          menuKey: 'clothing'
        }
      },
      {
        path: 'page-components',
        name: 'AdminPageComponents',
        component: () => import('@/views/LayOut/pages/management/PageComponentManagement.vue'),
        meta: {
          title: '组件库',
          requiresAuth: true
        }
      },
      {
        path: 'pages',
        name: 'AdminPages',
        component: () => import('@/views/LayOut/pages/management/PageManagement.vue'),
        meta: {
          title: '我的页面',
          requiresAuth: true
        }
      },
      {
        path: 'menu-permission',
        name: 'AdminMenuPermission',
        component: () => import('@/views/LayOut/pages/permission/MenuPermissionManager.vue'),
        meta: {
          title: '权限管理',
          requiresAuth: true,
          adminOnly: true,
          menuKey: 'menu-permission'
        }
      },
      {
        path: 'upload',
        name: 'AdminUpload',
        component: () => import('@/views/LayOut/pages/tools/Upload.vue'),
        meta: {
          title: '我的素材',
          requiresAuth: true
        }
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('@/views/LayOut/pages/settings/Settings.vue'),
        meta: {
          title: '站点设置',
          requiresAuth: true
        }
      },
      {
        path: 'profile',
        name: 'AdminProfile',
        component: () => import('@/views/LayOut/pages/profile/Profile.vue'),
        meta: {
          title: '个人中心',
          requiresAuth: true
        }
      }
    ]
  }
]

export default layoutRoutes
