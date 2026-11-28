<script setup lang="ts">
// 統一的圖示元件：使用 Google Fonts 的 Material Symbols（Rounded）。
// 全站不再使用 emoji，確保跨平台一致。
const props = withDefaults(
  defineProps<{ name: string; size?: number; fill?: boolean; weight?: number }>(),
  { size: 24, fill: false, weight: 500 },
)
</script>

<template>
  <span
    class="material-symbols-rounded icon"
    :style="{
      fontSize: props.size + 'px',
      'font-variation-settings': `'FILL' ${props.fill ? 1 : 0}, 'wght' ${props.weight}, 'GRAD' 0, 'opsz' ${props.size}`,
    }"
    aria-hidden="true"
  >{{ props.name }}</span>
</template>

<style scoped>
.icon { line-height: 1; display: inline-flex; vertical-align: middle; user-select: none; }
</style>
