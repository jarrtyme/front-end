<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
function goBack() {
  const previous = window.history.state?.back
  if (previous && previous !== '/404') router.back()
  else router.replace('/')
}
</script>

<template>
  <main class="missing">
    <div class="number" aria-hidden="true">404</div>
    <h1>找不到这个页面</h1>
    <p>链接可能已失效，或页面已下线。请检查地址，或返回首页继续浏览。</p>
    <nav aria-label="页面导航">
      <router-link to="/">返回首页</router-link>
      <button type="button" @click="goBack">返回上一页</button>
    </nav>
  </main>
</template>

<style scoped>
.missing {
  min-height: 100dvh;
  display: grid;
  justify-items: center;
  align-content: center;
  padding: 40px 24px;
  background: radial-gradient(ellipse at 50% 30%, #fff, #f3f5fa 75%);
  color: #1d1d1f;
  text-align: center;
}
.number {
  font-size: clamp(108px, 23vw, 254px);
  font-weight: 750;
  line-height: 1;
  letter-spacing: -.075em;
  padding-right: .075em;
  background: linear-gradient(120deg, #1676d7, #7251bc 55%, #b44775);
  background-clip: text;
  color: transparent;
}
h1 { font-size: clamp(30px, 5vw, 52px); margin: 24px 0 12px; letter-spacing: -.04em }
p { max-width: 26em; font-size: 17px; line-height: 1.65; color: #57575c }
nav { display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 32px }
a, button {
  font: inherit;
  color: #1d1d1f;
  background: #e6e7eb;
  border: none;
  border-radius: 999px;
  padding: 13px 24px;
  cursor: pointer;
  text-decoration: none;
  transition: transform .2s, filter .2s;
}
a { background: #006bd6; color: white }
a:hover, button:hover { filter: brightness(.94) }
a:active, button:active { transform: scale(.97) }
@media (prefers-reduced-motion: reduce) {
  a, button { transition: none }
}
</style>
