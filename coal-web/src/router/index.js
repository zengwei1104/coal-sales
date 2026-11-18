import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/LoginView.vue')
  },
  {
    path: '/',
    component: () => import('../layout/Layout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/dashboard/HomeView.vue'),
        meta: { title: '工作台' }
      },
      // ---- 个人中心（所有登录用户可访问，不参与角色菜单过滤） ----
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('../views/profile/index.vue'),
        meta: { title: '个人中心' }
      },
      // ---- 客户与合同 ----
      {
        path: 'biz/customer',
        name: 'Customer',
        component: () => import('../views/biz/customer/index.vue'),
        meta: { title: '客户管理' }
      },
      {
        path: 'biz/contract',
        name: 'Contract',
        component: () => import('../views/biz/contract/index.vue'),
        meta: { title: '合同管理' }
      },
      // ---- 销售订单 ----
      {
        path: 'order/list',
        name: 'SaleOrder',
        component: () => import('../views/order/list/index.vue'),
        meta: { title: '订单管理' }
      },
      // ---- 称重发运 ----
      {
        path: 'weigh/ticket',
        name: 'WeighTicket',
        component: () => import('../views/weigh/ticket/index.vue'),
        meta: { title: '磅单录入' }
      },
      // ---- 产品与库存 ----
      {
        path: 'stock/product',
        name: 'Product',
        component: () => import('../views/stock/product/index.vue'),
        meta: { title: '产品管理' }
      },
      {
        path: 'stock/query',
        name: 'StockQuery',
        component: () => import('../views/stock/query/index.vue'),
        meta: { title: '库存查询' }
      },
      {
        path: 'stock/record',
        name: 'StockRecord',
        component: () => import('../views/stock/record/index.vue'),
        meta: { title: '库存流水' }
      },
      {
        path: 'stock/check',
        name: 'StockCheck',
        component: () => import('../views/stock/check/index.vue'),
        meta: { title: '库存盘点' }
      },
      // ---- 结算与财务 ----
      {
        path: 'finance/settle',
        name: 'Settlement',
        component: () => import('../views/finance/settle/index.vue'),
        meta: { title: '结算管理' }
      },
      {
        path: 'finance/payment',
        name: 'Payment',
        component: () => import('../views/finance/payment/index.vue'),
        meta: { title: '回款管理' }
      },
      // ---- 统计报表 ----
      {
        path: 'report/trend',
        name: 'SalesTrend',
        component: () => import('../views/report/trend/index.vue'),
        meta: { title: '销售趋势' }
      },
      {
        path: 'report/rank',
        name: 'CoalRank',
        component: () => import('../views/report/rank/index.vue'),
        meta: { title: '煤种排行' }
      },
      {
        path: 'report/customer',
        name: 'CustomerRank',
        component: () => import('../views/report/customer/index.vue'),
        meta: { title: '客户排行' }
      },
      {
        path: 'report/payment',
        name: 'PaymentRate',
        component: () => import('../views/report/payment/index.vue'),
        meta: { title: '回款率统计' }
      },
      {
        path: 'report/stock-warning',
        name: 'StockWarning',
        component: () => import('../views/report/stockWarning/index.vue'),
        meta: { title: '库存预警' }
      },
      // ---- 系统管理 ----
      {
        path: 'system/user',
        name: 'SysUser',
        component: () => import('../views/system/user/index.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'system/role',
        name: 'SysRole',
        component: () => import('../views/system/role/index.vue'),
        meta: { title: '角色管理' }
      },
      {
        path: 'system/dict',
        name: 'SysDict',
        component: () => import('../views/system/dict/index.vue'),
        meta: { title: '数据字典' }
      },
      // ---- 其他模块页面后续按同样方式逐个补充 ----
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 各角色默认首页（非 ADMIN/MANAGER 不允许进工作台，登录后落到各自模块）
const roleDefaultPath = {
  SALES: '/biz/customer',
  WEIGHMAN: '/weigh/ticket',
  STOCK: '/stock/query',
  FINANCE: '/finance/settle'
}

// 登录守卫：未登录跳转登录页
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.path === '/login') {
    next()
  } else if (!token) {
    next('/login')
  } else if (to.path === '/dashboard') {
    // 工作台仅对管理员、销售经理开放
    const roleCode = JSON.parse(localStorage.getItem('userInfo') || '{}').roleCode
    if (roleCode === 'ADMIN' || roleCode === 'MANAGER') {
      next()
    } else {
      // 其余角色跳转到各自默认页面
      next(roleDefaultPath[roleCode] || '/login')
    }
  } else {
    next()
  }
})

export default router
