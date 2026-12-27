<template>
  <el-table class="admin-table" :cell-style="cellStyle">
    <slot />
  </el-table>
</template>

<script setup>
function cellStyle({ column }) {
  return { '--field-label': JSON.stringify(column.label || '选择') }
}
</script>

<style scoped>
@media (max-width: 850px) {
  .admin-table :deep(.el-table__header-wrapper:not(:has(.el-checkbox))),
  .admin-table :deep(colgroup),
  .admin-table :deep(.el-table__inner-wrapper::before),
  .admin-table :deep(.el-table__cell::before) {
    display: none;
  }

  .admin-table :deep(.el-scrollbar__view) {
    width: 100% !important;
  }

  .admin-table :deep(.el-table__header),
  .admin-table :deep(.el-table__body),
  .admin-table :deep(tbody),
  .admin-table :deep(thead),
  .admin-table :deep(tr) {
    display: block;
    width: 100% !important;
  }

  .admin-table :deep(th:not(:has(.el-checkbox))) {
    display: none;
  }

  .admin-table :deep(.el-table__row) {
    border: 1px solid #e5e5ea;
    border-radius: 14px;
    margin: 0 0 12px;
    overflow: hidden;
  }

  .admin-table :deep(td.el-table__cell) {
    position: static !important;
    display: grid;
    grid-template-columns: minmax(70px, 30%) minmax(0, 1fr);
    align-items: center;
    text-align: left;
    padding: 8px 12px;
    background: #fff;
    box-shadow: none;
  }

  .admin-table :deep(td.el-table__cell::before) {
    display: block;
    content: var(--field-label) !important;
    position: static;
    width: auto;
    height: auto;
    box-shadow: none !important;
    color: #68686e;
    font-size: 13px;
  }

  .admin-table :deep(td .cell) {
    padding: 0;
    width: auto !important;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .admin-table :deep(td:last-child) {
    border-bottom: 0;
  }

  .admin-table :deep(td:last-child:has(.el-button)) {
    display: block;
    background: #f5f5f7;
  }

  .admin-table :deep(td:last-child:has(.el-button)::before) {
    display: none;
  }

  .admin-table :deep(td:last-child .cell:has(.el-button)) {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
  }

  .admin-table :deep(.el-button) {
    margin: 0;
    min-height: 36px;
    font-size: 14px;
  }
}
</style>
