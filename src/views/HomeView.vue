<script setup>
// 從 vue 引入響應式狀態 (ref)、計算屬性 (computed)、掛載完成鉤子 (onMounted)
import { computed, onMounted } from 'vue'

// 引入 Pinia Store
import { useYoubikeStore } from '../stores/youbike'

// 從 chart.js 引入繪製圖表所需的底層元件
import {
  Chart as ChartJS, // 引入 Chart 核心類別並重新命名為 ChartJS
  Title, // 引入圖表標題元件
  Tooltip, // 引入滑鼠懸停提示框元件
  Legend, // 引入圖例說明元件
  BarElement, // 引入長條圖柱狀圖形元件
  CategoryScale, // 引入 X 軸類別刻度（適用於文字標籤如：大安區）
  LinearScale, // 引入 Y 軸數值刻度（適用於數字如：10, 20）
  ArcElement, // 引入圓餅圖/甜甜圈圖的弧形圖形元件
} from 'chart.js'

// 從 vue-chartjs 引入已封裝好的 Vue 圖表組件 (Bar 長條圖, Doughnut 甜甜圈圖)
import { Bar, Doughnut } from 'vue-chartjs'

// 使用 ChartJS.register() 註冊所有引入的元件，圖表才能正常運作
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, ArcElement)

// 實例化 Pinia Store
const youbikeStore = useYoubikeStore()

// 使用 computed() 安全取得 Pinia 中的 stations 陣列
const stationsList = computed(() => youbikeStore.stations || [])

// 使用 computed() 計算站點總數：讀取 stationsList 的長度 (.length)
const totalStations = computed(() => stationsList.value.length)

// 使用 computed() 計算全北市總可借車輛數
// 使用 .reduce() 陣列方法：對陣列進行累加
const totalBikes = computed(() =>
  stationsList.value.reduce((sum, item) => sum + (item.available_rent_bikes || 0), 0),
)

// 使用 computed() 計算無車可借的站點總數
const noBikeStations = computed(
  () => stationsList.value.filter((item) => item.available_rent_bikes === 0).length,
)

// 使用 computed() 計算滿站無位的站點總數
const fullStations = computed(
  () => stationsList.value.filter((item) => item.available_return_bikes === 0).length,
)

// 使用 computed() 計算長條圖所需的行政區數據
const districtBarData = computed(() => {
  const districtMap = {}

  // 使用 .forEach() 陣列方法：遍歷 Pinia 中的站點資料
  stationsList.value.forEach((item) => {
    const area = item.sarea
    districtMap[area] = (districtMap[area] || 0) + (item.available_rent_bikes || 0)
  })

  // 回傳 Chart.js 長條圖規定的資料結構物件
  return {
    labels: Object.keys(districtMap),
    datasets: [
      {
        label: '可借車輛數',
        data: Object.values(districtMap),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  }
})

// 使用 computed() 計算圓餅圖/甜甜圈圖所需的狀態分布數據
const statusDoughnutData = computed(() => {
  // 正常服務站點數 = 總站點數 - 無車站點數 - 滿站在點數
  const normal = totalStations.value - noBikeStations.value - fullStations.value

  // 回傳 Chart.js 甜甜圈圖規定的資料結構物件
  return {
    labels: ['正常服務', '無車可借', '滿站無位'],
    datasets: [
      {
        data: [normal, noBikeStations.value, fullStations.value],
        backgroundColor: ['#10b981', '#ef4444', '#f59e0b'],
      },
    ],
  }
})

// 定義圖表的配置選項物件
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
}

// 當 Vue 元件掛載完成時，透過 Pinia Action 抓取最新資料
onMounted(() => {
  youbikeStore.fetchStations()
})
</script>

<template>
  <div class="space-y-8">
    <!-- 載入中狀態 (讀取 Store 的 loading) -->
    <div v-if="youbikeStore.loading" class="text-center py-20 text-slate-500 font-medium">
      數據資料載入中...
    </div>

    <template v-else>
      <!-- KPI 卡片區塊 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">營運站點總數</p>
          <p class="text-3xl font-extrabold text-slate-800 mt-2">
            {{ totalStations }} <span class="text-sm font-normal text-slate-500">站</span>
          </p>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            即時總可借車輛
          </p>
          <p class="text-3xl font-extrabold text-emerald-600 mt-2">
            {{ totalBikes.toLocaleString() }}
            <span class="text-sm font-normal text-slate-500">輛</span>
          </p>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">無車可借站點</p>
          <p class="text-3xl font-extrabold text-rose-500 mt-2">
            {{ noBikeStations }} <span class="text-sm font-normal text-slate-500">站</span>
          </p>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">滿站無位站點</p>
          <p class="text-3xl font-extrabold text-amber-500 mt-2">
            {{ fullStations }} <span class="text-sm font-normal text-slate-500">站</span>
          </p>
        </div>
      </div>

      <!-- 圖表展示區 -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 mb-4">各行政區可借車輛總數</h3>
          <div class="h-80">
            <Bar :data="districtBarData" :options="chartOptions" />
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 mb-4">站點狀態分布</h3>
          <div class="h-80 flex items-center justify-center">
            <Doughnut :data="statusDoughnutData" :options="chartOptions" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
