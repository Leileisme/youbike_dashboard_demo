// 1. 從 pinia 套件引入 defineStore 函式，用來建立狀態管理倉庫
import { defineStore } from 'pinia'
// 2. 從 vue 套件引入 ref，用來宣告「響應式變數」（資料變了畫面會跟著變）
import { ref } from 'vue'

/**
 * 3. 這一大串以 /** 開頭的註解，叫做 JSDoc。
 * 它不是程式碼，它給 VS Code 編輯器看的。
 * 因為你說你不會 TS，這是一個「不用學 TS，但能讓編輯器有自動提示」的神兵利器！
 * 它定義了一個 YouBikeStation 物件裡面有哪些屬性以及它們是什麼資料型別 (string, number)。
 */
/**
 * @typedef {Object} YouBikeStation
 * @property {string} sno - 站點代號
 * @property {string} sna - 站點名稱
 * @property {string} sarea - 行政區
 * @property {number} available_rent_bikes - 可借車輛
 * @property {number} available_return_bikes - 可還空位
 * @property {string} mday - 資料更新時間
 */

// 4. 定義並匯出名為 'youbike' 的 Pinia 倉庫（採用 Composition API 寫法）
export const useYoubikeStore = defineStore('youbike', () => {
  // 5. 宣告 stations 陣列，預設是空陣列，用來存放所有站點資料
  /** @type {import('vue').Ref<YouBikeStation[]>} */
  const stations = ref([])

  // 6. 宣告 loading 布林值，預設為 false，用來控制讀取中狀態（轉圈圈或骨架屏）
  /** @type {import('vue').Ref<boolean>} */
  const loading = ref(false)

  // 7. 宣告 errorMessage，預設是 null。如果有錯就會變成錯誤字串
  /** @type {import('vue').Ref<string | null>} */
  const errorMessage = ref(null)

  // 8. 定義非同步函式 fetchStations，專門用來跟政府 API 抓資料
  const fetchStations = async () => {
    // 9. 剛開始抓資料時：把 loading 設為 true（開始轉圈），並把舊的錯誤訊息清空
    loading.value = true
    errorMessage.value = null

    try {
      // 10. 發送網路請求去抓 YouBike 即時資料
      const response = await fetch(
        'https://tcgbusfs.blob.core.windows.net/dotapp/youbike/v2/youbike_immediate.json',
      )

      // 11. 如果伺服器回應不成功（例如 404 找不到網頁，或 500 伺服器掛了）
      // 就手動丟出一個錯誤，讓底下的 catch 攔截
      if (!response.ok) throw new Error('伺服器異常')

      // 12. 把抓到的資料轉成 JSON 格式
      /** @type {YouBikeStation[]} */
      const data = await response.json()

      // 13. 把資料塞進 stations 裡面，畫面就會同步更新
      stations.value = data
    } catch (error) {
      // 14. 萬一網路斷線、Timeout 或上面 throw 失敗，程式會跳到這裡
      // 我們把錯誤訊息指定給 errorMessage，準備秀給使用者看
      errorMessage.value = error.message
    } finally {
      // 15. 不管成功還是失敗，finally 區塊都會執行
      // 把 loading 關掉（停止轉圈/關閉骨架屏）
      loading.value = false
    }
  }

  // 17. 💡 新增：根據站點代號 (sno) 從陣列中找尋特定站點的函式
  const getStationById = (sno) => {
    return stations.value.find((item) => item.sno === sno)
  }

  // 16. 把這些變數與函式回傳出去，讓外面的元件（像 App.vue 或其他頁面）可以呼叫使用
  return {
    stations,
    loading,
    errorMessage,
    fetchStations,
    getStationById, // 💡 記得要把這個新函式加進來，外面的詳細頁才找得到！
  }
})
