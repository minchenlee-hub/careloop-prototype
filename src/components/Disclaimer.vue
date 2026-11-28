<script setup lang="ts">
// 官方規定的提示文字：一字不改，不可收合
</script>

<template>
  <aside class="disclaimer" role="note" aria-label="使用提示">
    本作品提供之資訊僅供輔助參考，不能取代獸醫師之診斷、治療或專業建議。貓犬之健康與營養需求可能因個體狀況而異，如有健康疑慮或需要調整飲食與照護方式，請諮詢合格獸醫師。
  </aside>
</template>

<style scoped>
.disclaimer {
  margin-top: 20px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--neutral-100);
  color: var(--neutral-700);
  font-size: 13px; /* 內文 15px 的 87% */
  line-height: 1.6;
  border-left: 3px solid var(--neutral-500);
}
</style>
