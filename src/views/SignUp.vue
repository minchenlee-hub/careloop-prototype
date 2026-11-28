<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()

// 第三方快速登入（Demo：沒有真實 OAuth，直接以示範帳號進入；
// 正式串接請改用各平台官方 SDK 與品牌素材）
function social() {
  care.login('demo@careloop.app')
  router.push('/pets')
}

const providers = [
  { key: 'facebook', label: 'Facebook 快速登入', icon: '/member-icons/facebook.svg' },
  { key: 'google', label: 'Google 快速登入', icon: '/member-icons/google.svg' },
]
</script>

<template>
  <div class="signup">
    <div class="avatar"><Icon name="pets" :size="54" fill /></div>

    <h1>建立帳號</h1>
    <p class="sub">選一種方式，開始照護你的毛孩。</p>

    <div class="opts">
      <button v-for="p in providers" :key="p.key" class="opt" @click="social">
        <img class="logo" :src="p.icon" alt="" /><span>{{ p.label }}</span>
      </button>

      <div class="or"><span>或</span></div>

      <button class="opt primary" @click="router.push('/signup/email')">
        <Icon name="mail" :size="20" /><span>使用 Email 註冊</span>
      </button>
    </div>

    <p class="have">已經有帳號了？<button class="link" @click="router.push('/login')">登入</button></p>
    <p class="demo">Demo 示範：第三方登入未串接，會直接以示範帳號進入。</p>
  </div>
</template>

<style scoped>
.signup {
  min-height: 100vh; display: flex; flex-direction: column; align-items: stretch;
  background: var(--neutral-50); padding: 44px 28px 28px;
}
.avatar { width: 100px; height: 100px; align-self: center; border-radius: 50%; background: var(--brand-100); color: var(--primary); display: grid; place-items: center; }
h1 { text-align: center; font-size: 34px; font-weight: 800; color: var(--neutral-900); margin: 12px 0 4px; }
.sub { text-align: center; font-size: 14px; color: var(--neutral-500); margin-bottom: 24px; }
.opts { display: flex; flex-direction: column; gap: 12px; }
.opt {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 13px 16px; border-radius: var(--radius); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
  background: #fff; color: var(--neutral-900); border: 1.5px solid var(--neutral-300); box-shadow: var(--shadow-soft);
}
.logo { width: 22px; height: 22px; flex-shrink: 0; object-fit: contain; }
.opt.primary { background: var(--action); color: #fff; border-color: transparent; }
.opt.primary .icon { color: #fff; }
.or { display: flex; align-items: center; gap: 12px; color: var(--neutral-500); font-size: 13px; font-weight: 600; margin: 4px 0; }
.or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--neutral-300); }
.have { text-align: center; font-size: 14px; color: var(--neutral-700); margin-top: 24px; }
.link { border: none; background: none; font: inherit; font-weight: 800; color: var(--neutral-900); text-decoration: underline; cursor: pointer; padding: 0; }
.demo { text-align: center; font-size: 12px; color: var(--neutral-500); margin-top: 8px; }
</style>
