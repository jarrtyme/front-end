<script setup>
import { computed } from 'vue'

const props = defineProps({ block: { type: Object, required: true } })
const lines = computed(() => props.block.inline.text.split('\n').map(line => line.trim()).filter(Boolean))
const metrics = computed(() => lines.value.map(line => {
  const [value, ...label] = line.split(/[|｜]/)
  return { value: value.trim(), label: label.join(' ').trim() }
}))
</script>

<template>
  <dl v-if="block.displayType === 'metrics'" class="metrics">
    <div v-for="(item, index) in metrics" :key="index">
      <dt>{{ item.label }}</dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
  <section v-else class="feature" :class="{ cover: block.displayType === 'spotlight' }">
    <img v-if="block.displayType === 'spotlight'" :src="block.items[0]?.media.url" alt="" />
    <div class="copy">
      <h2>{{ lines[0] }}</h2>
      <p v-if="lines.length > 1">{{ lines.slice(1).join('\n') }}</p>
    </div>
  </section>
</template>

<style scoped>
.feature, .metrics {
  container-type: inline-size;
  margin: 0;
  overflow-wrap: anywhere;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
}
.feature {
  position: relative;
  display: grid;
  place-items: center;
  text-align: center;
  background: #f5f5f7;
  color: #515154;
}
.copy {
  position: relative;
  padding: 12cqw 7cqw;
}
h2 {
  margin: 0;
  font-size: clamp(30px, 9cqw, 92px);
  letter-spacing: -.045em;
  line-height: 1.1;
  font-weight: 700;
}
.feature:not(.cover) h2 {
  background: linear-gradient(105deg, #1245ae, #8146bc 55%, #ba315d);
  background-clip: text;
  color: transparent;
}
p {
  margin: 1em auto 0;
  max-width: 36em;
  font-size: clamp(16px, 3cqw, 24px);
  white-space: pre-line;
}
.cover {
  min-height: clamp(320px, 65vw, 720px);
  background: #171719;
  color: white;
  overflow: hidden;
  border-radius: 24px;
  align-items: end;
}
.cover img, .cover::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover::before {
  content: '';
  z-index: 1;
  background: linear-gradient(transparent 15%, #000b);
}
.cover .copy { z-index: 2; }
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
  gap: 12px;
}
.metrics div {
  display: flex;
  flex-direction: column-reverse;
  justify-content: center;
  gap: 8px;
  padding: 32px 20px;
  background: #f5f5f7;
  border-radius: 22px;
  color: #515154;
}
dd {
  margin: 0;
  font-size: clamp(28px, 6cqw, 54px);
  font-weight: 650;
  letter-spacing: -.04em;
  color: #1d1d1f;
}
</style>
