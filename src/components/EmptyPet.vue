<script setup lang="ts">
import { useRouter } from 'vue-router'
import Icon from './Icon.vue'

const router = useRouter()
</script>

<template>
  <div class="empty-state">
    <div class="empty-inner">
      <p class="muted">還沒有毛孩檔案<br>先新增一隻，就能使用這個功能！</p>
      <button class="btn btn-soft" @click="router.push('/new')">
        <Icon name="add" :size="20" /> 新增毛孩
      </button>
      <button class="link" @click="router.push('/pets')">回毛孩清單</button>
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  position: relative; width: 100%; min-height: 60vh; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  text-align: center; color: var(--neutral-700);
  padding: 24px 28px;
}
.empty-state::before {
  content: ''; position: absolute; inset: 0; z-index: 0;
  background: center top / cover no-repeat url('/empty-pets.png');
  opacity: .3;
}
.empty-inner { position: relative; z-index: 1; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 16px; }
.empty-inner .muted { text-align: center; font-size: 17px; font-weight: 600; line-height: 1.6; color: var(--neutral-700); }
.btn-soft { background: var(--primary-soft); color: var(--primary); width: auto; padding-left: 28px; padding-right: 28px; }
.btn-soft:hover { background: #c8ddd8; }
.link { border: none; background: none; color: var(--neutral-500); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; }
</style>
