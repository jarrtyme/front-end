<template>
  <div class="apple-layout">
    <!-- 顶部导航栏 -->
    <header
      v-if="route.name !== 'PageStudio'"
      class="apple-header"
      :class="{ 'header-scrolled': isScrolled }"
    >
      <nav class="nav-container" aria-label="管理台导航" @keydown.esc="dismissMenu">
        <button
          class="mobile-nav"
          @click="toggleDropdown('navigation')"
          :aria-expanded="activeDropdown === 'navigation'"
        >
          {{ route.meta.title }}<el-icon><ArrowDown /></el-icon>
        </button>
        <ul class="nav-menu" :class="{ expanded: activeDropdown === 'navigation' }">
          <li
            v-for="menu in menuItems"
            :key="menu.key"
            class="nav-item"
            :class="{ active: activeMenu === menu.key }"
          >
            <button class="nav-link" :aria-expanded="menu.children ? activeDropdown === menu.key : undefined"
              :aria-current="route.path === menu.path ? 'page' : undefined"
              @click="handleMenuClick(menu)">{{ menu.label }}</button>

            <!-- 下拉菜单 -->
            <div
              v-if="menu.children && menu.children.length > 0"
              class="dropdown-menu"
              :class="{ show: activeDropdown === menu.key }"
              @click.stop
            >
              <div class="dropdown-content">
                <button
                  v-for="child in menu.children"
                  :key="child.key"
                  class="dropdown-item"
                  :class="{ active: route.path === child.path }"
                  @click="handleSubMenuClick(child)"
                >
                  <span class="dropdown-item-content">
                    <span class="dropdown-item-title">{{ child.label }}</span>
                    <span v-if="child.description" class="dropdown-item-desc">{{ child.description }}</span>
                  </span>
                </button>
              </div>
            </div>
          </li>
        </ul>

        <!-- 右侧用户信息 -->
        <div class="nav-right">
          <div class="user-menu">
            <button class="user-avatar" aria-label="账户菜单" :aria-expanded="showUserDropdown" @click.stop="toggleUserMenu">
              <el-avatar :size="28" :src="userStore.userInfo?.avatar">
                {{ userStore.userName?.charAt(0) || 'U' }}
              </el-avatar>
            </button>
            <div class="user-dropdown" :class="{ show: showUserDropdown }" @click.stop>
              <div class="user-info">
                <div class="user-name">{{ userStore.userName || '用户' }}</div>
                <div class="user-email">{{ userStore.userInfo?.email || '' }}</div>
              </div>
              <div class="user-dropdown-divider"></div>
              <button class="user-dropdown-item" @click="handleProfile">
                <el-icon><User /></el-icon>
                <span>个人中心</span>
              </button>
              <button class="user-dropdown-item" @click="handleSettings">
                <el-icon><Setting /></el-icon>
                <span>设置</span>
              </button>
              <div class="user-dropdown-divider"></div>
              <button class="user-dropdown-item logout" @click="handleLogout">
                <el-icon><SwitchButton /></el-icon>
                <span>退出登录</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>

    <div v-if="isOverlayVisible" class="dropdown-overlay" @click="closeAllDropdowns"></div>

    <!-- 主内容区域 -->
    <main class="apple-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup>
import { User, Setting, SwitchButton, ArrowDown } from '@element-plus/icons-vue'
import { isAdmin } from '@/config/role'

defineOptions({
  name: 'AdminLayout'
})

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// 滚动状态
const isScrolled = ref(false)

// 激活的下拉菜单
const activeDropdown = ref('')
const showUserDropdown = ref(false)

const isOverlayVisible = computed(() => {
  return activeDropdown.value !== '' || showUserDropdown.value
})

const menuItems = computed(() => {
  const items = [
    { key: 'dashboard', label: '我的站点', path: '/admin/dashboard' },
    { key: 'pages', label: '我的页面', path: '/admin/pages' },
    { key: 'content', label: '我的内容', path: '/admin/content' },
    { key: 'upload', label: '我的素材', path: '/admin/upload' },
    { key: 'settings', label: '站点设置', path: '/admin/settings' }
  ]
  if (userStore.hasMenuPermission('clothing')) {
    items.push({ key: 'clothing', label: '服装管理', path: '/admin/clothing' })
  }
  if (isAdmin(userStore.userRole)) {
    const children = [
      { key: 'dashboard', label: '平台概览', path: '/admin/platform' },
      { key: 'users', label: '用户管理', path: '/admin/users' },
      { key: 'menu-permission', label: '权限管理', path: '/admin/menu-permission' }
    ].filter(child => userStore.hasMenuPermission(child.key))
    if (children.length) items.push({ key: 'platform', label: '平台管理', children })
  }
  return items
})
const activeMenu = computed(
  () =>
    menuItems.value.find(
      menu =>
        menu.children?.some(child => child.path === route.path) ||
        (menu.path && (route.path === menu.path || route.path.startsWith(menu.path + '/')))
    )?.key
)

const toggleDropdown = key => {
  if (activeDropdown.value === key) {
    activeDropdown.value = ''
  } else {
    activeDropdown.value = key
    showUserDropdown.value = false
  }
}

const closeAllDropdowns = () => {
  activeDropdown.value = ''
  showUserDropdown.value = false
}

function dismissMenu(event) {
  event.currentTarget.querySelector('button[aria-expanded="true"]')?.focus()
  closeAllDropdowns()
}

// 处理菜单点击
const handleMenuClick = menu => {
  if (!menu.children || menu.children.length === 0) {
    router.push(menu.path)
    closeAllDropdowns()
  } else {
    toggleDropdown(menu.key)
  }
}

// 处理子菜单点击
const handleSubMenuClick = child => {
  router.push(child.path)
  closeAllDropdowns()
}

// 处理用户菜单
const toggleUserMenu = () => {
  showUserDropdown.value = !showUserDropdown.value
  if (showUserDropdown.value) {
    activeDropdown.value = ''
  }
}

// 处理个人中心
const handleProfile = () => {
  router.push('/admin/profile')
  closeAllDropdowns()
}

// 处理设置
const handleSettings = () => {
  router.push('/admin/settings')
  closeAllDropdowns()
}

// 退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  } catch (error) {
    // 用户取消操作
  } finally {
    closeAllDropdowns()
  }
}

// 监听滚动
onMounted(() => {
  const handleScroll = () => {
    isScrolled.value = window.scrollY > 10
  }
  window.addEventListener('scroll', handleScroll)
  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
  })

  // 加载菜单权限
  if (userStore.isLoggedIn && route.name !== 'AdminDashboard' && !route.meta.menuKey) {
    userStore.loadMenuPermissions()
  }
})
</script>

<style lang="scss" scoped>
.apple-layout {
  min-height: 100vh;
  background-color: var(--el-bg-color-page);
}

.apple-header {
  position: sticky;
  top: 0;
  z-index: 18;
  background-color: rgba(255, 255, 255, 0.463);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  // border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;

  &.header-scrolled {
    background-color: rgba(255, 255, 255, 0.95);
    // box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  }
}

.nav-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
}

.nav-logo {
  font-size: 17px;
  font-weight: 400;
  color: #1d1d1f;
  cursor: pointer;
  transition: opacity 0.3s;

  &:hover {
    opacity: 0.7;
  }
}

.nav-menu {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0;
  flex: 1;
  justify-content: center;
}

.nav-item {
  margin: 0 4px;

  &.active {
    .nav-link {
      color: #0066cc;
      font-weight: 650;
    }
  }
}

.nav-link {
  display: block;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 400;
  color: #1d1d1f;
  text-decoration: none;
  cursor: pointer;
  transition: opacity 0.3s;
  line-height: 44px;
  white-space: nowrap;

  &:hover {
    opacity: 0.7;
  }
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 0;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: top center;
  z-index: 99999;
  width: 100%;
  &.show {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
}

.dropdown-content {
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: saturate(180%) blur(20px);
  padding: 8px 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  grid-auto-rows: minmax(fit-content, auto);
  gap: 12px;
}

.dropdown-item {
  text-align: left;
  min-height: 44px;
  padding: 5px;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }

  &.active { color: #0066cc; }
}

.dropdown-item-content {
  .dropdown-item-title {
    font-size: 13px;
    font-weight: 400;
    color: #1d1d1f;
    margin-bottom: 2px;
    font-weight: 600;
  }

  .dropdown-item-desc {
    font-size: 11px;
    color: #86868b;
    line-height: 1.4;
  }
}

.nav-right {
  display: flex;
  align-items: center;
}

.user-menu {
  position: relative;
}

.user-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  cursor: pointer;
  transition: opacity 0.3s;

  &:hover {
    opacity: 0.7;
  }
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-radius: 12px;
  padding: 8px 0;
  min-width: 200px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  border: 0.5px solid rgba(0, 0, 0, 0.1);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform: translateY(-8px);
  width: 100%;

  &.show {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }
}

.user-info {
  overflow-wrap: anywhere;
  padding: 12px 16px;

  .user-name {
    font-size: 13px;
    font-weight: 500;
    color: #1d1d1f;
    margin-bottom: 4px;
  }

  .user-email {
    font-size: 11px;
    color: #86868b;
  }
}

.user-dropdown-divider {
  height: 0.5px;
  background-color: rgba(0, 0, 0, 0.1);
  margin: 8px 0;
}

.user-dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  font-size: 13px;
  color: #1d1d1f;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }

  &.logout {
    color: #ff3b30;
  }

  .el-icon {
    font-size: 16px;
  }
}

.dropdown-overlay {
  position: fixed;
  top: 44px;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(232, 232, 237, 0.4);
  backdrop-filter: blur(8px);
  z-index: 10;
}

.apple-main {
  min-height: calc(100vh - 44px);
  padding: 0;
}

// 页面切换动画
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.mobile-nav {
  display: none;
}
.apple-header {
  background: #ffffffd9;
  border-bottom: 1px solid #00000010;
}
.nav-container :deep(.el-avatar) {
  background: #1d1d1f;
  color: white;
  font-size: 13px;
  text-transform: uppercase;
}
@media (max-width: 850px) {
  .nav-container {
    padding: 0 20px;
    height: 50px;
  }
  .mobile-nav {
    display: flex;
    align-items: center;
    gap: 8px;
    background: none;
    border: 0;
    font: inherit;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.03em;
    color: #1d1d1f;
    min-height: 44px;
  }
  .mobile-nav .el-icon {
    font-size: 14px;
    flex-shrink: 0;
    transition: transform .2s ease;
  }
  .mobile-nav[aria-expanded="true"] .el-icon { transform: rotate(180deg); }
  .nav-menu {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: white;
    max-height: 75dvh;
    overflow: auto;
    padding: 8px 22px 24px;
  }
  .nav-menu.expanded {
    display: block;
  }
  .nav-item {
    margin: 0;
  }
  .nav-link {
    font-size: 18px;
    padding: 0;
  }
  .nav-item:has(.dropdown-menu) .nav-link {
    display: none;
  }
  .dropdown-menu {
    position: static;
    visibility: visible;
    pointer-events: auto;
    opacity: 1;
    transform: none;
    width: auto;
    box-shadow: none;
  }
  .dropdown-content {
    padding: 0;
  }
  .dropdown-item {
    display: block;
    width: 100%;
    padding: 8px 0;
  }
  .dropdown-item-desc {
    display: none;
  }
  .dropdown-item-title {
    font-size: 18px;
  }
}
</style>

<style lang="scss">
@media (max-width: 850px) {
  .apple-main {
    .el-card__body,
    .el-card__header {
      padding: 14px 12px;
    }

    .card-header,
    .card-header > div,
    .panel-header,
    .panel-actions,
    .menu-actions,
    .action-buttons,
    .search-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .card-header .el-button,
    .panel-actions .el-button,
    .menu-actions .el-button,
    .action-buttons .el-button {
      margin: 0;
    }

    .search-bar > .el-input,
    .search-bar > .el-select,
    .filter-group > .el-input,
    .filter-group > .el-select {
      width: 100% !important;
      margin: 0 !important;
    }

    .filter-group,
    .filter-group .el-radio-group {
      min-width: 0;
      max-width: 100%;
      flex-basis: 100%;
    }

    .el-pagination {
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px 4px;
      white-space: normal;
    }

    .el-pagination .el-pagination__jump {
      display: none;
    }

    .el-pagination .el-pager li,
    .el-pagination .btn-prev,
    .el-pagination .btn-next {
      min-width: 32px;
      margin: 0;
    }

    :is(.settings-page, .profile-page) .el-form-item__content:has(> .el-button) {
      margin-left: 0 !important;
      gap: 10px;

      > .el-button { margin: 0; }
    }

    .menu-permission-page .el-row {
      row-gap: 12px;
    }

    .menu-permission-page .user-table {
      max-height: 45dvh;
    }
  }
}
</style>
