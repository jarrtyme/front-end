<template>
  <article>
    <h1 v-if="article.title">{{ article.title }}</h1>
    <p v-if="article.summary">{{ article.summary }}</p>
    <div v-html="html"></div>
  </article>
</template>
<script setup>
import DOMPurify from 'dompurify'
import { marked } from 'marked'
const props = defineProps({ article: { type: Object, required: true } })
const html = computed(() =>
  DOMPurify.sanitize(marked.parse(props.article.markdown || '', { breaks: true }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button'],
    FORBID_ATTR: ['style']
  })
)
</script>
<style scoped>
article {
  font-family: var(--app-font-family);
  font-size: 17px;
  line-height: 1.65;
  color: #1d1d1f;
  overflow-wrap: anywhere;
  max-width: 760px;
  margin: auto;
  padding: 34px 20px;
  text-align: left;
}
h1 {
  line-height: 1.3;
  margin: 0 0 16px;
  font-size: clamp(28px, 8vw, 38px);
  font-weight: 650;
  letter-spacing: -0.03em;
  color: inherit;
  text-wrap: balance;
}
article > p {
  color: #6e6e73;
}
article :deep(img) {
  max-width: 100%;
  height: auto;
}
article :deep(pre) {
  overflow: auto;
  background: #f5f5f7;
  padding: 12px;
}
article :deep(ul),
article :deep(ol) {
  padding-left: 20px;
}
article :deep(p) {
  margin: 12px 0;
}
article :deep(ul) {
  list-style: disc;
}
article :deep(ol) {
  list-style: decimal;
}
article :deep(li::marker) {
  color: currentColor;
}
article :deep(p:last-child) {
  margin-bottom: 0;
}
article :deep(h2) {
  font-size: 24px;
  letter-spacing: -0.02em;
  font-weight: 600;
}
article :deep(a) {
  color: #0066cc;
}
</style>
