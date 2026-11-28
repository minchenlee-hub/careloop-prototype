<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()

const email = ref('')
const password = ref('')
const confirm = ref('')

const emailOk = computed(() => /.+@.+\..+/.test(email.value.trim()))
const matchOk = computed(() => password.value.length >= 4 && password.value === confirm.value)
const canSubmit = computed(() => emailOk.value && matchOk.value)

function register() {
  if (!canSubmit.value) return
  // Demo：沒有真實註冊後端，建立帳號後直接以此 email 登入
  care.login(email.value.trim())
  router.push('/pets')
}
</script>

<template>
  <div class="signup">
    <button class="back" aria-label="返回" @click="router.push('/signup')"><Icon name="chevron_left" :size="26" /></button>

    <div class="avatar"><Icon name="mail" :size="48" /></div>
    <h1>以 Email 註冊</h1>
    <p class="sub">用 Email 與密碼建立帳號。</p>

    <div class="form">
      <label class="lbl">Email</label>
      <div class="field"><input v-model="email" type="email" placeholder="you@example.com" /></div>

      <label class="lbl">密碼</label>
      <div class="field"><input v-model="password" type="password" placeholder="至少 4 碼" /></div>

      <label class="lbl">確認密碼</label>
      <div class="field"><input v-model="confirm" type="password" placeholder="再輸入一次密碼" @keydown.enter="register" /></div>

      <p v-if="confirm && !matchOk" class="warn">兩次密碼不一致，或長度不足 4 碼。</p>

      <button class="loginbtn" :disabled="!canSubmit" @click="register">建立帳號</button>
    </div>

    <p class="demo">Demo 示範：不會真的驗證，建立後直接進入。</p>
  </div>
</template>

<style scoped>
.signup {
  position: relative;
  min-height: 100vh; display: flex; flex-direction: column; align-items: stretch;
  background: var(--neutral-50); padding: 44px 28px 28px;
}
.back { position: absolute; top: 18px; left: 16px; border: none; background: #fff; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; color: var(--neutral-900); box-shadow: var(--shadow-soft); }
.avatar { width: 88px; height: 88px; align-self: center; border-radius: 50%; background: var(--brand-100); color: var(--primary); display: grid; place-items: center; margin-top: 12px; }
h1 { text-align: center; font-size: 30px; font-weight: 800; color: var(--neutral-900); margin: 12px 0 4px; }
.sub { text-align: center; font-size: 14px; color: var(--neutral-500); margin-bottom: 20px; }
.form { display: flex; flex-direction: column; gap: 8px; }
.lbl { font-size: 13px; font-weight: 700; color: var(--neutral-700); margin-top: 6px; }
.field { background: linear-gradient(90deg, var(--primary), var(--action)); padding: 2px; border-radius: 16px; }
.field input { border: none; border-radius: 14px; width: 100%; padding: 14px; font: inherit; font-size: 16px; background: #fff; color: var(--neutral-900); }
.field input:focus { outline: none; }
.warn { font-size: 13px; color: var(--red); margin-top: 2px; }
.loginbtn {
  border: none; border-radius: var(--radius); padding: 16px; font: inherit; font-size: 17px; font-weight: 700;
  color: #fff; cursor: pointer; background: var(--action); box-shadow: var(--shadow-soft); margin-top: 14px;
}
.loginbtn:hover { background: var(--action-hover); }
.loginbtn:disabled { opacity: .5; cursor: not-allowed; }
.demo { text-align: center; font-size: 12px; color: var(--neutral-500); margin-top: 16px; }
</style>
