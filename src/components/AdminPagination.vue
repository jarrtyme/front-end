<template>
  <el-pagination
    :page-sizes="getPageSizeOptions(variant)"
    :pager-count="5"
    :layout="variant === 'media' ? 'total, sizes, prev, pager, next' : 'total, sizes, prev, pager, next, jumper'"
  />
</template>

<script setup>
import { getPageSizeOptions } from '@/config/pagination'

defineProps({
  variant: { type: String, default: 'standard' }
})
</script>
