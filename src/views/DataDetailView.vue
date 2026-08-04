<script setup>
// 從 vue 模組中引入響應式狀態 (ref)、計算屬性 (computed) 與生命週期鉤子 (onMounted)
import { ref, computed, onMounted } from 'vue'

// 從 vue-router 模組中引入 useRoute 與 useRouter 鉤子
// useRoute 用來讀取當前網址參數 (例如 /data-list/:id 中的 id)
// useRouter 用來執行頁面跳轉 (例如回上一頁)
import { useRoute, useRouter } from 'vue-router'

// ⚠️ 注意這裡要加上 {} 大括號！
import { useYoubikeStore } from '../stores/youbike'

// 執行 useRoute() 取得當前路由物件實例
const route = useRoute()

// 執行 useRouter() 取得路由器物件實例
const router = useRouter()

// 實例化 Youbike Store
const youbikeStore = useYoubikeStore()

// 從網址參數中取得當前頁面的站點編號 (sno)
const stationId = route.params.id

// 定義 stationDetail 響應式物件，預設為 null，用來儲存找到的單一站點詳細資料
const stationDetail = ref(null)

// 定義非同步函式 fetchDetailData，改透過 Pinia Store 取得 YouBike 資料並找出對應站點
const fetchDetailData = async () => {
  try {
    // 呼叫 store 的 fetchStations 取得全北市 YouBike 即時資料
    await youbikeStore.fetchStations()

    // 呼叫 store 的 getStationById 方法，比對 sno 是否等於網址傳入的 stationId
    const target = youbikeStore.getStationById(stationId)

    // 將找到的站點資料寫入 stationDetail 響應式變數中
    stationDetail.value = target || null
  } catch (err) {
    // 若 API 發生錯誤，印出錯誤訊息
    console.error('API Error:', err)
  }
}

// 使用 computed() 計算屬性：將 API 傳回的時間字串格式化（例如：2026-08-04 22:30:00）
const formattedTime = computed(() => {
  if (!stationDetail.value?.mday) return '無資料'
  const rawTime = stationDetail.value.mday
  // 將 YYYYMMDDHHmmss 格式進行字串切割與重組
  return `${rawTime.slice(0, 4)}${rawTime.slice(4, 6)}${rawTime.slice(6, 8)}${rawTime.slice(8, 10)} ${rawTime.slice(11, 12)}${rawTime.slice(12, 16)}`
})

// 定義返回列表頁的函式
const goBack = () => {
  // 呼叫 router.back() 讓瀏覽器返回上一頁，或使用 router.push('/data-list')
  router.back()
}

// 生命週期鉤子：元件掛載完成時執行非同步抓取資料
onMounted(() => fetchDetailData())
</script>

<template>
  <!-- 外層容器 -->
  <div class="space-y-6 max-w-4xl mx-auto">
    <!-- 返回上一頁按鈕與標題區塊 -->
    <div class="flex items-center justify-between">
      <!-- @click 點擊觸發 goBack 函式 -->
      <button
        @click="goBack"
        class="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-all cursor-pointer shadow-sm"
      >
        <span>←</span> 返回列表
      </button>

      <!-- 顯示站點編號標籤 -->
      <span class="text-xs font-mono bg-slate-200 text-slate-700 px-3 py-1 rounded-full">
        站點編號：{{ stationId }}
      </span>
    </div>

    <!-- v-if="youbikeStore.loading" 讀取 Pinia 的載入中狀態提示 -->
    <div v-if="youbikeStore.loading" class="text-center py-20 text-slate-500 font-medium">
      載入站點詳細資訊中...
    </div>

    <!-- v-else-if="!stationDetail" 當找不到站點資料時顯示 -->
    <div
      v-else-if="!stationDetail"
      class="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm space-y-4"
    >
      <p class="text-slate-500 font-medium">找不到編號為「{{ stationId }}」的站點資料。</p>
      <button
        @click="router.push('/data-list')"
        class="px-4 py-2 text-sm text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all"
      >
        回到站點列表
      </button>
    </div>

    <!-- v-else 正常渲染站點詳細資料 -->
    <div v-else class="space-y-6">
      <!-- 頂部主卡片：站點名稱與地址 -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex items-center gap-2">
          <!-- 顯示行政區標籤 -->
          <span class="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-md">
            {{ stationDetail.sarea }}
          </span>
          <!-- 顯示站點狀態（1: 正常營運） -->
          <span
            :class="[
              'text-xs font-bold px-2.5 py-1 rounded-md',
              stationDetail.act === '1' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800',
            ]"
          >
            {{ stationDetail.act === '1' ? '正常營運' : '暫停營運' }}
          </span>
        </div>

        <!-- 顯示站點名稱，並消除 'YouBike2.0_' 前綴 -->
        <h2 class="text-2xl font-bold text-slate-800">
          {{ stationDetail.sna.replace('YouBike2.0_', '') }}
        </h2>

        <!-- 顯示地址與 Google 地圖外連連結 -->
        <div
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-sm text-slate-600 border-t border-slate-100"
        >
          <p>📍 地址：{{ stationDetail.ar }}</p>

          <!-- 使用動態網址連結至 Google Maps 查看位置 -->
          <a
            :href="`https://www.google.com/maps/search/?api=1&query=${stationDetail.latitude},${stationDetail.longitude}`"
            target="_blank"
            rel="noopener noreferrer"
            class="text-emerald-600 hover:text-emerald-700 font-semibold underline inline-flex items-center gap-1"
          >
            在 Google 地圖上記錄與開啟 ↗
          </a>
        </div>
      </div>

      <!-- 中間兩欄卡片：即時車輛數與空位數統計 -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <!-- 可借車輛卡片 -->
        <div class="bg-emerald-50 border border-emerald-200 p-6 rounded-xl text-center space-y-1">
          <p class="text-sm font-semibold text-emerald-700">🚲 可借車輛</p>
          <p class="text-4xl font-extrabold text-emerald-600">
            {{ stationDetail.available_rent_bikes }}
          </p>
          <p class="text-xs text-emerald-500">輛</p>
        </div>

        <!-- 可還空位卡片 -->
        <div class="bg-slate-50 border border-slate-200 p-6 rounded-xl text-center space-y-1">
          <p class="text-sm font-semibold text-slate-600">🅿️ 可還空位</p>
          <p class="text-4xl font-extrabold text-slate-700">
            {{ stationDetail.available_return_bikes }}
          </p>
          <p class="text-xs text-slate-400">個</p>
        </div>
      </div>

      <!-- 底部詳細數據列表卡片 -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <h4 class="font-bold text-slate-800 border-b border-slate-100 pb-3">站點詳細數據</h4>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <!-- 緯度 -->
          <div class="flex justify-between py-2 border-b border-slate-50">
            <span class="text-slate-500">緯度 (Latitude)</span>
            <span class="font-mono text-slate-800">{{ stationDetail.latitude }}</span>
          </div>

          <!-- 經度 -->
          <div class="flex justify-between py-2 border-b border-slate-50">
            <span class="text-slate-500">經度 (Longitude)</span>
            <span class="font-mono text-slate-800">
              {{ stationDetail.longitude }}
            </span>
          </div>

          <!-- 總車格數 -->
          <div class="flex justify-between py-2 border-b border-slate-50">
            <span class="text-slate-500">總柱數 (車格)</span>
            <span class="font-bold text-slate-800"
              >{{
                stationDetail.available_rent_bikes + stationDetail.available_return_bikes
              }}
              柱</span
            >
          </div>

          <!-- 資料更新時間 -->
          <div class="flex justify-between py-2 border-b border-slate-50">
            <span class="text-slate-500">最後更新時間</span>
            <span class="font-mono text-slate-800">{{ formattedTime }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>