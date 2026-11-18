<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '../../store/user'
import { updateUserPassword } from '../../api/user'

const router = useRouter()
const userStore = useUserStore()

/* ==================== 账号信息（来自登录时缓存的 userInfo） ==================== */
const info = computed(() => userStore.userInfo || {})

const ROLE_NAME = {
  ADMIN: '系统管理员',
  MANAGER: '销售经理',
  SALES: '销售员',
  WEIGHMAN: '磅房人员',
  STOCK: '库管员',
  FINANCE: '财务人员'
}
const ROLE_TAG = {
  ADMIN: 'danger',
  MANAGER: 'warning',
  SALES: 'primary',
  WEIGHMAN: 'info',
  STOCK: 'success',
  FINANCE: 'warning'
}

const roleName = computed(() => ROLE_NAME[info.value.roleCode] || '未分配角色')
const roleTag = computed(() => ROLE_TAG[info.value.roleCode] || 'info')
const avatarText = computed(() =>
  (info.value.realName || info.value.username || 'U').slice(0, 1).toUpperCase()
)
const menuCount = computed(() => (userStore.menus || []).length)

/* ==================== 修改密码 ==================== */
const formRef = ref()
const submitting = ref(false)
const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const rules = {
  oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '长度需在 6~32 位之间', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value === form.oldPassword) {
          callback(new Error('新密码不能与当前密码相同'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value !== form.newPassword) {
          callback(new Error('两次输入的新密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const resetForm = () => {
  formRef.value?.resetFields()
  form.oldPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
}

const handleSubmit = () => {
  formRef.value?.validate(async valid => {
    if (!valid) return
    submitting.value = true
    try {
      await updateUserPassword(info.value.id, {
        oldPassword: form.oldPassword,
        newPassword: form.newPassword
      })

      // 后端在改密码后会删除 Redis 白名单里的 token（kickUser），
      // 旧 token 已经失效，这里必须同步清本地登录态，否则下一个请求就会 401。
      await ElMessageBox.alert(
        '密码已修改，当前登录已失效，请使用新密码重新登录。',
        '修改成功',
        { type: 'success', confirmButtonText: '去登录', showClose: false }
      ).catch(() => {})

      userStore.logout()
      router.replace('/login')
    } catch (e) {
      // 错误提示由 axios 响应拦截器统一弹出，这里只负责结束 loading
    } finally {
      submitting.value = false
    }
  })
}
</script>

<template>
  <div class="page">
    <div class="grid">
      <!-- 左：账号信息 -->
      <el-card class="card" shadow="never">
        <div class="profile">
          <div class="avatar">{{ avatarText }}</div>
          <div class="name">{{ info.realName || info.username || '未命名用户' }}</div>
          <div class="account">@{{ info.username || '—' }}</div>
          <el-tag :type="roleTag" effect="light" size="small">{{ roleName }}</el-tag>
        </div>

        <el-divider class="divider" />

        <ul class="meta">
          <li>
            <span>登录名</span>
            <b>{{ info.username || '—' }}</b>
          </li>
          <li>
            <span>用户编号</span>
            <b class="num">{{ info.id ?? '—' }}</b>
          </li>
          <li>
            <span>可访问模块</span>
            <b class="num">{{ menuCount }} 个</b>
          </li>
        </ul>

        <p class="tip">姓名、手机号等资料由管理员在「用户管理」中维护。</p>
      </el-card>

      <!-- 右：安全设置 -->
      <el-card class="card" shadow="never">
        <template #header>
          <div class="card-head">
            <span class="card-title">修改密码</span>
            <span class="card-sub">修改成功后当前登录会失效，需用新密码重新登录</span>
          </div>
        </template>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-width="100px"
          class="form"
          @submit.prevent
        >
          <el-form-item label="当前密码" prop="oldPassword">
            <el-input
              v-model="form.oldPassword"
              type="password"
              show-password
              autocomplete="current-password"
              placeholder="请输入当前密码"
            />
          </el-form-item>

          <el-form-item label="新密码" prop="newPassword">
            <el-input
              v-model="form.newPassword"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="6~32 位"
            />
          </el-form-item>

          <el-form-item label="确认新密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="请再次输入新密码"
              @keyup.enter="handleSubmit"
            />
          </el-form-item>

          <el-form-item>
            <el-button type="primary" :loading="submitting" @click="handleSubmit">
              保存修改
            </el-button>
            <el-button :disabled="submitting" @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: var(--space-4);
}

.grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

/* ---------- 账号信息 ---------- */
.profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) 0 var(--space-4);
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-amber-soft);
  color: var(--ink-900);
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.name {
  font-size: 18px;
  font-weight: 700;
  color: var(--ink-900);
}

.account {
  font-size: 13px;
  color: var(--ink-500);
  font-family: var(--font-numeric);
}

.divider {
  margin: var(--space-2) 0 var(--space-4);
}

.meta {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.meta li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 13px;
  color: var(--ink-600);
}

.meta b {
  color: var(--ink-900);
  font-weight: 600;
}

.meta .num {
  font-family: var(--font-numeric);
  font-variant-numeric: tabular-nums;
}

.tip {
  margin: var(--space-5) 0 0;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--ink-200);
  font-size: 12px;
  line-height: 1.6;
  color: var(--ink-500);
}

/* ---------- 修改密码 ---------- */
.card-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--ink-900);
}

.card-sub {
  font-size: 12px;
  color: var(--ink-500);
}

.form {
  max-width: 460px;
  padding-top: var(--space-2);
}

@media (max-width: 900px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
