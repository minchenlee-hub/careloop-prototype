<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'

const care = useCare()
const router = useRouter()

// Demo 帳號（示範用，不做真實驗證）
const email = ref('demo@careloop.app')
const password = ref('careloop')

function login() {
  if (!email.value.trim() || !password.value) return
  care.login(email.value.trim())
  router.push('/pets')
}
</script>

<template>
  <div class="login">
    <div class="panel">
      <h1>登入</h1>
      <div class="field">
        <input v-model="email" type="email" placeholder="Email" />
      </div>
      <div class="field">
        <input v-model="password" type="password" placeholder="密碼" @keydown.enter="login" />
      </div>
      <button class="loginbtn" :disabled="!email.trim() || !password" @click="login">登入</button>
      <p class="signup">還沒有帳號？<button class="su" @click="router.push('/signup')">註冊</button></p>
      <p class="demo">Demo 帳號已帶入，直接按「登入」即可體驗。</p>
    </div>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh; display: flex; flex-direction: column; justify-content: flex-end;
  background: url('/login-bg.jpg') center top / cover no-repeat;
}
.panel {
  margin: 0 18px 22px; border-radius: 28px;
  background: rgba(246, 240, 228, 0.62);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  padding: 22px 22px 26px; display: flex; flex-direction: column; gap: 14px;
  box-shadow: 0 10px 34px rgba(46, 42, 38, .22);
}
h1 { text-align: center; font-size: 36px; font-weight: 800; color: var(--neutral-900); margin: 8px 0 6px; }
.field { background: linear-gradient(90deg, var(--primary), var(--action)); padding: 2px; border-radius: 16px; }
.field input { border: none; border-radius: 14px; width: 100%; padding: 15px; font: inherit; font-size: 16px; background: #fff; color: var(--neutral-900); }
.field input:focus { outline: none; }
.loginbtn {
  border: none; border-radius: var(--radius); padding: 16px; font: inherit; font-size: 17px; font-weight: 700;
  color: #fff; cursor: pointer; background: var(--action); box-shadow: var(--shadow-soft); margin-top: 2px;
}
.loginbtn:hover { background: var(--action-hover); }
.loginbtn:disabled { opacity: .5; cursor: not-allowed; }
.signup { text-align: center; font-size: 14px; color: var(--neutral-700); margin-top: 2px; }
.su { border: none; background: none; font: inherit; font-weight: 800; color: var(--neutral-900); text-decoration: underline; cursor: pointer; padding: 0; }
.demo { text-align: center; font-size: 12px; color: var(--neutral-700); }
</style>
