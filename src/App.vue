<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useYoubikeStore } from './stores/youbike' // 💡 引入 Pinia Store

const route = useRoute()
const youbikeStore = useYoubikeStore()

// 動態取得目前路由的標題
const pageTitle = computed(() => route.meta.title || 'YouBike 即時監控系統')

// 💡 取得時間並格式化
const formattedTime = computed(() => {
  // 取得第一筆站點的 mday
  const rawMday = youbikeStore.stations[0]?.mday
  if (!rawMday) return '更新中...'

  // rawMday 長度若為 "2026-08-04 23:29:15"
  // 如果只想顯示時間 "23:29:15"，可以用 split 裁切：
  return rawMday.split(' ')[1] || rawMday
})

// 💡 手動重新整理（加上防呆邏輯）
const refreshData = () => {
  // 若正在載入中，直接擋掉防止重複發送 API
  if (youbikeStore.loading) return
  youbikeStore.fetchStations()
}

// 自動輪詢 Timer
let timer = null

// Sidebar 狀態
const isSidebarOpen = ref(true)
const isMobile = ref(false)

const checkScreenSize = () => {
  isMobile.value = window.innerWidth < 1024
  if (isMobile.value) {
    isSidebarOpen.value = false
  } else {
    isSidebarOpen.value = true
  }
}

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

const closeMobileSidebar = () => {
  if (isMobile.value) {
    isSidebarOpen.value = false
  }
}

watch(
  () => route.path,
  () => closeMobileSidebar(),
)

onMounted(() => {
  checkScreenSize()
  window.addEventListener('resize', checkScreenSize)

  // 💡 首次載入資料
  youbikeStore.fetchStations()

  // 💡 設定每 60 秒 (60000ms) 背景自動更新 API
  timer = setInterval(() => {
    youbikeStore.fetchStations()
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkScreenSize)
  // 💡 組件銷毀時清除計時器，避免記憶體洩漏
  if (timer) clearInterval(timer)
})
</script>

<template>
  <!-- 💡 錯誤提示橫幅 (Error Toast / Alert) -->
  <div
    v-if="youbikeStore.errorMessage"
    class="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center justify-between text-red-700 shadow-sm mb-6"
  >
    <div class="flex items-center space-x-3">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="h-6 w-6 text-red-500 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
      <div>
        <p class="font-bold text-sm">資料載入失敗</p>
        <p class="text-xs text-red-600 mt-0.5">{{ youbikeStore.errorMessage }}</p>
      </div>
    </div>
    <button
      @click="youbikeStore.fetchStations()"
      class="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 shadow-sm"
    >
      重新試一次
    </button>
  </div>

  <div class="min-h-screen bg-slate-100 font-sans flex text-slate-800 relative overflow-x-hidden">
    <!-- 行動裝置/平板模式下的背景黑遮罩 -->
    <div
      v-if="isMobile && isSidebarOpen"
      @click="closeMobileSidebar"
      class="fixed inset-0 bg-slate-900/60 z-40 backdrop-blur-sm transition-opacity"
    ></div>

    <!-- 左側 Sidebar 導覽列 -->
    <aside
      class="bg-slate-900 text-white flex flex-col shrink-0 shadow-xl transition-all duration-300 z-50"
      :class="[
        isMobile ? 'fixed inset-y-0 left-0 w-64' : 'relative',
        isMobile && !isSidebarOpen ? '-translate-x-full' : 'translate-x-0',
        !isMobile && isSidebarOpen ? 'w-64' : '',
        !isMobile && !isSidebarOpen ? 'w-20' : '',
      ]"
    >
      <!-- Logo 區域 -->
      <div
        class="p-4 border-b border-slate-800 flex items-center transition-all"
        :class="[!isSidebarOpen && !isMobile ? 'flex-col gap-3 justify-center' : 'justify-between']"
      >
        <div class="flex items-center gap-3">
          <div
            class="p-2 bg-white rounded-xl text-emerald-600 font-extrabold shrink-0 flex items-center justify-center shadow-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="5.5" cy="17.5" r="3.5" />
              <circle cx="18.5" cy="17.5" r="3.5" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 6h2.5l1.5 4" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 17.5L8.5 11 5.5 17.5" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 17.5h6.5L15 9H9.5" />
              <circle cx="9" cy="8.5" r="0.5" fill="currentColor" />
            </svg>
          </div>
          <div
            v-show="isSidebarOpen || isMobile"
            class="transition-opacity duration-200 whitespace-nowrap"
          >
            <h1 class="font-bold text-lg leading-tight">北市 YouBike</h1>
            <p class="text-xs text-slate-400">即時監控儀表板</p>
          </div>
        </div>

        <button
          @click="toggleSidebar"
          class="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors focus:outline-none shrink-0"
          title="切換側欄"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>

      <!-- 導覽連結區域 -->
      <nav class="flex-1 p-3 space-y-2 overflow-hidden">
        <router-link
          to="/"
          @click="closeMobileSidebar"
          class="flex items-center gap-3 px-3.5 py-3 rounded-xl font-medium text-slate-300 hover:bg-slate-800 transition-all whitespace-nowrap"
          :class="[!isSidebarOpen && !isMobile ? 'justify-center' : '']"
          active-class="!bg-emerald-500 !text-slate-950 font-semibold shadow-md"
          :title="!isSidebarOpen && !isMobile ? '儀表板總覽' : ''"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
            />
          </svg>
          <span v-show="isSidebarOpen || isMobile">儀表板總覽</span>
        </router-link>

        <router-link
          to="/data-list"
          @click="closeMobileSidebar"
          class="flex items-center gap-3 px-3.5 py-3 rounded-xl font-medium text-slate-300 hover:bg-slate-800 transition-all whitespace-nowrap"
          :class="[!isSidebarOpen && !isMobile ? 'justify-center' : '']"
          active-class="!bg-emerald-500 !text-slate-950 font-semibold shadow-md"
          :title="!isSidebarOpen && !isMobile ? '完整站點列表' : ''"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
            />
          </svg>
          <span v-show="isSidebarOpen || isMobile">完整站點列表</span>
        </router-link>
      </nav>

      <!-- 頁尾標籤 -->
      <div
        v-show="isSidebarOpen || isMobile"
        class="p-4 border-t border-slate-800 text-xs text-slate-500 text-center whitespace-nowrap"
      >
        Vue 3 + Tailwind + Chart.js
      </div>
    </aside>

    <!-- 右側主要內容區 -->
    <div class="flex-1 flex flex-col min-w-0 overflow-x-hidden">
      <!-- 頂部 Header（整合最後更新時間與重整按鈕） -->
      <header
        class="bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex justify-between items-center shadow-sm"
      >
        <div class="flex items-center gap-3">
          <button
            v-if="isMobile && !isSidebarOpen"
            @click="toggleSidebar"
            class="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors mr-1"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          <h2 class="text-lg md:text-xl font-bold text-slate-800">
            {{ pageTitle }}
          </h2>
        </div>

        <!-- 時間狀態與手動刷新區 -->
        <div class="flex items-center gap-2 md:gap-3">
          <!-- 最後更新時間提示 -->
          <div class="hidden md:flex flex-col items-end text-xs text-slate-500">
            <span class="flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              最後更新時間
            </span>
            <span class="font-mono font-semibold text-slate-700">{{ formattedTime }}</span>
          </div>

          <!-- 💡 防呆手動重整按鈕 -->
          <button
            @click="refreshData"
            :disabled="youbikeStore.loading"
            class="p-2 rounded-lg text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition-colors border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            :title="youbikeStore.loading ? '數據更新中，請稍候...' : '立即更新數據'"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5"
              :class="{ 'animate-spin text-emerald-600': youbikeStore.loading }"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>

          <!-- 連線狀態 Badge -->
          <span
            class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-ping"></span>
            <span class="hidden sm:inline">即時連線</span>
          </span>
        </div>
      </header>

      <!-- 頁面內容渲染區域 -->
      <div class="p-4 md:p-8 flex-1 overflow-y-auto">
        <router-view />
      </div>
    </div>
  </div>
</template>
