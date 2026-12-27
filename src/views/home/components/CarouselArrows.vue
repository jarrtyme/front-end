<template>
  <div class="carousel-arrows" :class="{ 'hide-disabled': hideDisabled }">
    <button type="button" class="arrow left-arrow" aria-label="上一张" :disabled="atStart" @click="emit('prev')">
      <el-icon><ArrowLeft /></el-icon>
    </button>
    <button type="button" class="arrow right-arrow" aria-label="下一张" :disabled="atEnd" @click="emit('next')">
      <el-icon><ArrowRight /></el-icon>
    </button>
  </div>
</template>

<script setup>
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

defineProps({ atStart: Boolean, atEnd: Boolean, hideDisabled: Boolean })
const emit = defineEmits(['prev', 'next'])
</script>

<style scoped>
.carousel-arrows {
  position: absolute;
  top: 50%;
  inset-inline: 0;
  box-sizing: border-box;
  transform: translateY(-50%);
  display: flex;
  justify-content: space-between;
  pointer-events: none;
  padding: 0 16px;
  z-index: 10;
}

.arrow {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 20px;
  color: #475669;
  pointer-events: all;
  position: relative;
}

.arrow:hover:not(:disabled) {
  background-color: rgba(255, 255, 255, 1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transform: scale(1.1);
}

.arrow:active:not(:disabled) {
  transform: scale(0.95);
}

.arrow:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  pointer-events: none;
}

.hide-disabled .arrow:disabled {
  visibility: hidden;
}
</style>
