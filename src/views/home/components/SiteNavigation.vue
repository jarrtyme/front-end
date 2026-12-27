<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useMediaQuery } from '@vueuse/core'

const props = defineProps({ navigation: { type: Object, required: true } })
const mobile = useMediaQuery('(max-width: 640px)')
const menu = ref()
const menuHead = ref()
const expanded = ref(false)

function openMenu(event) {
  const keyboard = event.detail === 0
  menu.value.showModal()
  if (!keyboard) menuHead.value.focus({ preventScroll: true })
  menu.value.scrollTop = 0
  expanded.value = true
}

function closeMenu() {
  if (menu.value?.open) menu.value.close()
  expanded.value = false
}

watch([mobile, () => props.navigation], closeMenu, { flush: 'sync' })
onBeforeUnmount(closeMenu)
</script>

<template>
  <nav
    v-if="mobile ? navigation.showMobileNav !== false : navigation.showDesktopNav !== false"
    class="site-nav"
    :style="{ '--nav-height': mobile ? (navigation.mobileNavHeight ?? 44) + 'px' : '44px' }"
    aria-label="站点导航"
  >
    <div class="nav-bar">
      <router-link v-if="navigation.homeId" class="brand" :to="'/jok/' + navigation.homeId">
        {{ navigation.name }}
      </router-link>
      <strong v-else class="brand">{{ navigation.name }}</strong>
      <button v-if="mobile" type="button" aria-label="打开导航菜单" aria-haspopup="dialog"
        :aria-expanded="expanded" aria-controls="site-menu" @click="openMenu">
        <span class="menu-icon"></span>
      </button>
      <component :is="mobile ? 'dialog' : 'div'" id="site-menu" ref="menu"
        class="site-links" aria-label="站点页面" @close="expanded = false"
        @click.self="closeMenu">
        <div v-if="mobile" ref="menuHead" tabindex="-1" class="menu-head">
          <button type="button" aria-label="关闭导航菜单" autofocus @click="closeMenu">
            <span class="menu-icon close"></span>
          </button>
        </div>
        <router-link v-for="item in navigation.items" :key="item.pageId"
          :to="'/jok/' + item.pageId" @click="closeMenu">
          {{ item.label }}
        </router-link>
      </component>
    </div>
  </nav>
</template>

<style scoped>
.site-nav {
  position: sticky;
  top: 0;
  z-index: 30;
  background: #fbfbfdec;
  backdrop-filter: saturate(180%) blur(20px);
  color: #1d1d1f;
}
.nav-bar, .menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--nav-height);
  max-width: 1040px;
  margin-inline: auto;
  padding-inline: 24px;
  gap: 36px;
}
a {
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}
.brand {
  max-width: 45%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: var(--nav-height);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -.025em;
}
.site-links:not(dialog) {
  display: flex;
  gap: clamp(20px, 3vw, 40px);
  overflow-x: auto;
}
.site-links a {
  display: flex;
  align-items: center;
  min-height: 44px;
  font-size: 13px;
}
.site-links a:hover, .site-links .router-link-active { color: #0066cc; }
.site-nav a:focus-visible { outline: 2px solid #0071e3; outline-offset: -2px; }
@media (max-width: 640px) {
  .nav-bar, .menu-head { padding-inline: 20px 8px; gap: 12px; }
  .brand { max-width: none; font-size: 16px; }
  button {
    display: grid;
    place-items: center;
    flex: 0 0 44px;
    height: 44px;
  }
  button:focus-visible {
    outline: 2px solid #0071e3;
    outline-offset: -5px;
    border-radius: 12px;
  }
  .menu-icon { width: 18px; display: grid; gap: 5px; }
  .menu-icon::before, .menu-icon::after {
    content: '';
    height: 1.5px;
    background: currentColor;
    border-radius: 2px;
  }
  .close::before { transform: translateY(3.25px) rotate(45deg); }
  .close::after { transform: translateY(-3.25px) rotate(-45deg); }
  dialog.site-links {
    outline: none;
    position: fixed;
    inset: 0 0 auto;
    width: 100%;
    max-width: none;
    height: 100vh;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0 0 calc(24px + env(safe-area-inset-bottom));
    box-sizing: border-box;
    border: 0;
    background: white;
    color: inherit;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  dialog.site-links::backdrop {
    background: white;
  }
  .menu-head {
    outline: none;
    position: sticky;
    top: 0;
    justify-content: flex-end;
    background: white;
    margin-bottom: 12px;
  }
  .site-links .router-link-active { color: inherit; }
  .site-links a {
    padding: 6px clamp(28px, 11vw, 56px);
    box-sizing: border-box;
    font-size: 28px;
    font-weight: 600;
    letter-spacing: -.025em;
    line-height: 1.15;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: reveal-nav .23s ease-out; }
  @keyframes reveal-nav {
    from { opacity: 0; transform: translateY(-14px); }
    to { opacity: 1; transform: translateY(0); }
  }
}
</style>
