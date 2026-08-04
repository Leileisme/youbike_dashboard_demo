import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: '儀表板總覽' },
    },
    {
      path: '/data-list',
      name: 'DataList',
      component: () => import('../views/DataListView.vue'),
      meta: { title: '完整站點列表' },
    },
    {
      path: '/data-list/:id',
      name: 'DataDetail',
      component: () => import('../views/DataDetailView.vue'),
      meta: { title: '站點詳情' },
    },
  ],
})

export default router
