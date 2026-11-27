import { createRouter, createWebHistory } from 'vue-router'

// Importando as Views
import LoginView from '@/features/auth/views/LoginView.vue'
import RegisterView from '@/features/auth/views/RegisterView.vue'
import HomeView from '@/features/dashboard/views/HomeView.vue'
import TransactionsView from '@/features/transactions/views/TransactionsView.vue'
import TransactionUpsertView from '@/features/transactions/views/TransactionUpsertView.vue'
import ChartsView from '@/features/charts/views/ChartsView.vue'
import AccountsView from '@/features/accounts/views/AccountsView.vue'
import AccountUpsertView from '@/features/accounts/views/AccountUpsertView.vue'
import CardsView from '@/features/cards/views/CardsView.vue'
import CardDetailView from '@/features/cards/views/CardDetailView.vue'
import CardUpsertView from '@/features/cards/views/CardUpsertView.vue'
import { useAuthStore } from '@/features/auth/store/authStore'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
  },
  {
    path: '/register',
    name: 'Register',
    component: RegisterView,
  },
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/transactions',
    name: 'Transactions',
    component: TransactionsView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/transactions/new',
    name: 'TransactionCreate',
    component: TransactionUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/transactions/:id/edit',
    name: 'TransactionEdit',
    component: TransactionUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/accounts',
    name: 'Accounts',
    component: AccountsView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/accounts/new',
    name: 'AccountCreate',
    component: AccountUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/accounts/:id/edit',
    name: 'AccountEdit',
    component: AccountUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/cards',
    name: 'Cards',
    component: CardsView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/cards/new',
    name: 'CardCreate',
    component: CardUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/cards/:id/edit',
    name: 'CardEdit',
    component: CardUpsertView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/cards/:id',
    name: 'CardDetail',
    component: CardDetailView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
  {
    path: '/charts',
    name: 'Charts',
    component: ChartsView,
    meta: {
      requiresLayout: true,
      requiresAuth: true,
    },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _, next) => {
  const authStore = useAuthStore()
  const isAuthenticated = !!authStore.token

  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'Login' })
  } else if ((to.name === 'Login' || to.name === 'Register') && isAuthenticated) {
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
