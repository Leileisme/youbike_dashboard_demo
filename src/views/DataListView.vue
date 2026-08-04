<script setup>
// 從 vue 模組中引入響應式狀態 (ref)、計算屬性 (computed)、生命週期 (onMounted) 與 偵聽器 (watch)
import { ref, computed, onMounted, watch } from 'vue'

// 從 vue-router 模組中引入 useRouter 鉤子，用來執行頁面路由跳轉
import { useRouter } from 'vue-router'

// 引入 Pinia Store
import { useYoubikeStore } from '../stores/youbike'

// 執行 useRouter() 建立 router 實例物件
const router = useRouter()

// 實例化 Pinia Store
const youbikeStore = useYoubikeStore()

// 定義 searchKeyword 響應式字串，綁定關鍵字搜尋輸入框
const searchKeyword = ref('')

// 【UX 優化 1】定義 selectedArea 響應式字串，綁定行政區下拉篩選選單
const selectedArea = ref('')

// 【UX 優化 2】定義 currentPage 響應式數字，預設為第 1 頁
const currentPage = ref(1)

// 【UX 優化 2】定義 pageSize 響應式數字，預設每頁顯示 10 筆，可由使用者切換 (10, 20, 50, 100)
const pageSize = ref(10)

// 【UX 優化 3】定義 jumpPageInput 響應式變數，用來綁定「直接跳頁」輸入框的內容
const jumpPageInput = ref('')

// 1. 計算屬性：取得所有不重複的行政區清單（改為讀取 youbikeStore.stations）
const areaOptions = computed(() => {
  const list = youbikeStore.stations || []
  const areas = list.map((item) => item.sarea)
  // 使用 Array.from(new Set(...)) 進行陣列去重
  return Array.from(new Set(areas))
})

// 2. 計算屬性：結合「搜尋關鍵字」與「行政區篩選」的站點過濾陣列（改為讀取 youbikeStore.stations）
const filteredStations = computed(() => {
  const list = youbikeStore.stations || []
  return list.filter((item) => {
    // 檢查站點名稱與行政區是否包含關鍵字
    const matchesKeyword =
      item.sna.includes(searchKeyword.value) || item.sarea.includes(searchKeyword.value)
    // 檢查行政區是否符合下拉選單（若未選擇區域，則預設全選通過）
    const matchesArea = selectedArea.value === '' || item.sarea === selectedArea.value

    return matchesKeyword && matchesArea
  })
})

// 3. 計算屬性：計算過濾後的總筆數
const totalItems = computed(() => filteredStations.value.length)

// 4. 計算屬性：動態計算總頁數（根據目前選擇的 pageSize）
const totalPages = computed(() => Math.ceil(totalItems.value / pageSize.value) || 1)

// 5. 計算屬性：裁切出當前頁面要顯示的站點資料
const paginatedStations = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredStations.value.slice(start, end)
})

// 6. 計算屬性：動態產生頁碼按鈕陣列 (例如：[1, 2, 3, 4, 5])
const pageNumbers = computed(() => {
  const pages = []
  // 設定最多同時顯示 5 個數字頁碼按鈕
  const maxButtons = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxButtons / 2))
  let end = start + maxButtons - 1

  if (end > totalPages.value) {
    end = totalPages.value
    start = Math.max(1, end - maxButtons + 1)
  }

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  return pages
})

// 當搜尋關鍵字、行政區或每頁筆數改變時，自動重置頁碼回到第 1 頁
watch([searchKeyword, selectedArea, pageSize], () => {
  currentPage.value = 1
})

// 切換頁碼的函式
const changePage = (targetPage) => {
  if (targetPage >= 1 && targetPage <= totalPages.value) {
    currentPage.value = targetPage
  }
}

// 【UX 優化 3】處理直接輸入頁碼跳轉的函式
const handleJumpPage = () => {
  const pageNum = parseInt(jumpPageInput.value, 10)
  // 檢查輸入是否為合法數字且符合頁數範圍
  if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages.value) {
    currentPage.value = pageNum
    jumpPageInput.value = '' // 清空跳頁輸入框
  } else {
    alert(`請輸入有效的頁碼 (1 ~ ${totalPages.value})`)
  }
}

// 跳轉至詳情頁的函式
const goToDetail = (id) => {
  router.push(`/data-list/${id}`)
}

// 組件掛載完成時觸發 Pinia 的 fetchStations 動作
onMounted(() => {
  youbikeStore.fetchStations()
})
</script>

<template>
  <div class="space-y-6">
    <!-- 頂部功能區：包含搜尋、行政區篩選與總筆數顯示 -->
    <div
      class="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm gap-4"
    >
      <div>
        <h3 class="text-lg font-bold text-slate-800">全北市站點一覽</h3>
        <p class="text-xs text-slate-500 mt-0.5">
          共找到 <span class="font-bold text-emerald-600">{{ totalItems }}</span> 筆站點資料
        </p>
      </div>

      <!-- 控制區：行政區下拉選單 + 搜尋框 -->
      <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
        <!-- 行政區下拉篩選選單 -->
        <select
          v-model="selectedArea"
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">全部行政區</option>
          <option v-for="area in areaOptions" :key="area" :value="area">
            {{ area }}
          </option>
        </select>

        <!-- 關鍵字搜尋框 -->
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="搜尋站點名稱..."
          class="px-4 py-2 border border-slate-300 rounded-lg text-sm flex-1 md:w-56 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
        />
      </div>
    </div>

    <!-- 載入中狀態 -->
    <div v-if="youbikeStore.loading" class="text-center py-20 text-slate-500 font-medium">
      載入站點資料中...
    </div>

    <!-- 資料表格區塊 -->
    <div v-else class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <table class="w-full text-left border-collapse">
        <thead
          class="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider"
        >
          <tr>
            <th class="p-4">行政區</th>
            <th class="p-4">站點名稱</th>
            <th class="p-4">可借車輛</th>
            <th class="p-4">可還空位</th>
            <th class="p-4">操作</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100 text-sm">
          <tr
            v-for="item in paginatedStations"
            :key="item.sno"
            class="hover:bg-slate-50 transition-colors"
          >
            <td class="p-4 font-medium text-slate-600">{{ item.sarea }}</td>
            <td class="p-4 font-semibold text-slate-800">
              {{ item.sna.replace('YouBike2.0_', '') }}
            </td>
            <td class="p-4 text-emerald-600 font-bold">{{ item.available_rent_bikes }}</td>
            <td class="p-4 text-slate-600">{{ item.available_return_bikes }}</td>
            <td class="p-4">
              <button
                @click="goToDetail(item.sno)"
                class="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-all cursor-pointer"
              >
                詳細資料
              </button>
            </td>
          </tr>

          <tr v-if="paginatedStations.length === 0">
            <td colspan="5" class="p-8 text-center text-slate-400">沒有符合條件的站點資料。</td>
          </tr>
        </tbody>
      </table>

      <!-- 強化版底部分頁控制器 -->
      <div
        class="flex flex-col md:flex-row items-center justify-between p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-600 gap-4"
      >
        <!-- 左側：切換每頁顯示筆數 -->
        <div class="flex items-center space-x-2">
          <span>每頁顯示：</span>
          <select
            v-model.number="pageSize"
            class="px-2 py-1 border border-slate-300 rounded bg-white text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option :value="10">10 筆</option>
            <option :value="20">20 筆</option>
            <option :value="50">50 筆</option>
            <option :value="100">100 筆</option>
          </select>
          <span class="text-slate-400">| 第 {{ currentPage }} / {{ totalPages }} 頁</span>
        </div>

        <!-- 中間：頁碼按鈕控制器 -->
        <div class="flex items-center space-x-1">
          <button
            @click="changePage(1)"
            :disabled="currentPage === 1"
            class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            «
          </button>

          <button
            @click="changePage(currentPage - 1)"
            :disabled="currentPage === 1"
            class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            ‹
          </button>

          <button
            v-for="page in pageNumbers"
            :key="page"
            @click="changePage(page)"
            :class="[
              'px-3 py-1 rounded border transition-all cursor-pointer',
              currentPage === page
                ? 'bg-emerald-600 text-white font-bold border-emerald-600'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
            ]"
          >
            {{ page }}
          </button>

          <button
            @click="changePage(currentPage + 1)"
            :disabled="currentPage === totalPages"
            class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            ›
          </button>

          <button
            @click="changePage(totalPages)"
            :disabled="currentPage === totalPages"
            class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            »
          </button>
        </div>

        <!-- 右側：直接跳頁 -->
        <div class="flex items-center space-x-2">
          <span>跳至</span>
          <input
            v-model="jumpPageInput"
            @keyup.enter="handleJumpPage"
            type="number"
            min="1"
            :max="totalPages"
            class="w-12 px-2 py-1 border border-slate-300 rounded text-center bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <span>頁</span>
          <button
            @click="handleJumpPage"
            class="px-2.5 py-1 text-slate-700 bg-slate-200 hover:bg-slate-300 rounded cursor-pointer transition-all"
          >
            確定
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
