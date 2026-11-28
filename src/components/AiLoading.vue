<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <div class="loading" role="status">
    <span class="dots"><i /><i /><i /></span>{{ text }}
  </div>
</template>

<style scoped>
.loading { display: flex; align-items: center; gap: 10px; color: var(--brand-600); font-size: 14px; padding: 8px 0; }
.dots { display: inline-flex; gap: 4px; }
.dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--brand-300); animation: b 1s infinite ease-in-out; }
.dots i:nth-child(2) { animation-delay: .15s; }
.dots i:nth-child(3) { animation-delay: .3s; }
@keyframes b { 0%, 80%, 100% { opacity: .3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
</style>
