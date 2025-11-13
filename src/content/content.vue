<template>
  <el-config-provider namespace="CRX-el">
    <div v-if="state.showToolsDom" class="COMMISSION-container-ui">
<!--      <div @click="onRunStartExcel">点击开始对比静态数据</div>-->
      <div v-if="!state.loading">
        <div>已经同步到{{ state.list.length }}个商品</div>
        <div class="Com-button-ui" style="margin-top: 8px" @click="onOpenPlat">点击开始对比</div>
        <div class="Com-button-ui" style="margin-top: 8px" @click="onOpenDialog">打开历史数据</div>
      </div>
      <div v-else>
        <div>已经完成{{ state.GoodsList.length }}/{{ state.list.length }}个商品</div>
      </div>
    </div>
    <main-dialog ref="mainDialogRef" @handleClear="handleClear"></main-dialog>
    <login-dialog ref="loginDialogRef"></login-dialog>
    <login-daduoduo-dialog ref="loginDaduoduoDialogRef"></login-daduoduo-dialog>
    <platform-selection-dialog ref="platformSelectionDialogRef" @ok="onOkStart"></platform-selection-dialog>
  </el-config-provider>
</template>
<script setup>
import { onBeforeMount, onMounted, reactive, ref, created } from 'vue'
import MainDialog from './components/mainDialog/mainDialog.vue'
import LoginDialog from "./components/login-dialog.vue";
import PlatformSelectionDialog from "./components/platform-selection-dialog.vue";
import LoginDaduoduoDialog from "./components/login-daduoduo-dialog.vue";
import goodsListExcel from "../utils/pids.js"

const mainDialogRef = ref()
const loginDialogRef = ref()
const platformSelectionDialogRef = ref()
const loginDaduoduoDialogRef = ref()

const state = reactive({
  list: [],
  GoodsList: [],
  loading: false,
  db: {},
  dbList: [],
  showToolsDom: window.location.pathname === '/dashboard/merch-picking-cart',
  isHasYtt: false,
  isHasDdd: false,
  isHasYunYuanSu: false
})

window.addEventListener('message', (event) => {
  if (event.source === window) {
    if (event.data.action === 'onGetGoodsCarList') {
      console.log(event.data.data, 'event.data.data')
      event.data.data?.list.forEach(item => {
        if (!item?.product_card?.base_product_info?.is_disabled) {
          state.list.push(item?.product_card)
        }
      })
    }
  }
})

window.addEventListener('popstate', function() {
  var newRoute = window.location.pathname;
  if (newRoute === '/dashboard/merch-picking-cart') {
    handleClear()
    state.list = []
    state.showToolsDom = true
  } else {
    state.showToolsDom = false
  }
})

onMounted(() => {
  initDB()
})

const onOpenPlat = () => {
  platformSelectionDialogRef.value.onOpen()
}

const onOkStart = (isHasYtt = false, isHasDdd = false, isHasYunYuanSu = false) => {
  state.isHasYtt = isHasYtt
  state.isHasDdd = isHasDdd
  state.isHasYunYuanSu = isHasYunYuanSu
  onStart()
}

const onRunStartExcel = async () => {
  if (!sessionStorage.getItem('daduoduo_sign')) {
    await loginDaduoduoDialogRef.value.onOpen()
  }
  console.log(goodsListExcel.length)
  const list = []
  const arr = ['3679005306790215697','3602973580503204262','3615734333299629911','3638925933068559207','3636320494371866251','3629845680874509925','3709107209850978678','3705796045607928392','3644272059510584408','3636675836452730131','3576726517293671391','3667681702681117041','3671453369047842962','3688273148081471498']
  let l = 0
  for (let i in goodsListExcel) {
    l = l + 1
    chrome.runtime.sendMessage({
      action: 'goStartRunExcel',
      data: {
        sign: sessionStorage.getItem('xunyu_sign'),
        goods: goodsListExcel[i],
        daduoduo_sign: sessionStorage.getItem('daduoduo_sign')
      }
    }, (response) => {
      if (response?.product_id) {
        list.push({
          ...response
        })
      }
      console.log(l, goodsListExcel.length, list.length)
      if (l === goodsListExcel.length || l === 30000 || l === 59000 || l === 90000 || l === 50) {
        // 抖老板,辕推推,达多多
        let csvContent = '商品id,公开佣金,蝉选补贴前佣金,蝉选补贴后佣金,达多多佣金\n';
        list.forEach((item) => {
          // ${item?.dlb_ratio},${item?.ytt_ratio},${item?.daDuoDuo_ratio}
          // let row = `="${item?.product_id}",${item?.cos_ratio},${item?.common_cos_ratio},${item?.cx_ratio},${item?.xunyu_ratio}`;
          let row = `="${item?.product_id}",${item?.cos_ratio},${item?.common_cos_ratio},${item?.cx_ratio},${item?.daDuoDuo_ratio}`;
          csvContent += row + '\n';
        })
        // 创建Blob对象
        const blob = new Blob([csvContent], { type: 'text/csv' })
        // 创建URL
        const url = window.URL.createObjectURL(blob)
        // 创建<a>元素并触发下载
        const a = document.createElement('a')
        a.href = url
        a.download = '选品车-佣金比对.csv'
        document.body.appendChild(a)
        a.click();
        // 释放URL对象
        window.URL.revokeObjectURL(url)
      }
    })
    await wait(200)
  }
}

const onStart = async () => {
  let s = sessionStorage.getItem('xunyu_sign')
  let sign = ''
  if (!s) {
    sign = await loginDialogRef.value.onOpen()
  }
  console.log(sign, 'sign')
  let daduoduo_sign = ''
  if (state.isHasDdd && !sessionStorage.getItem('daduoduo_sign')) {
    daduoduo_sign = await loginDaduoduoDialogRef.value.onOpen()
  }
  console.log(daduoduo_sign, 'daduoduo_sign')
  state.loading = true
  handleClear()
  let l = 0
  for (let i in state.list) {
    chrome.runtime.sendMessage({
      action: 'goStartRun',
      data: {
        sign: sessionStorage.getItem('xunyu_sign'),
        goods: state.list[i],
        isHasYtt: state.isHasYtt,
        daduoduo_sign: sessionStorage.getItem('daduoduo_sign'),
        isHasDdd: state.isHasDdd,
        isHasYunYuanSu: state.isHasYunYuanSu
      }
    }, (response) => {
      l = l + 1
      if (response?.product_id) {
        state.GoodsList.push({
          ...response,
          index: i - 0,
          isCheckBox: true
        })
      }
      if (l === state.list.length) {
        state.GoodsList.sort((a, b) => a.index - b.index);
        mainDialogRef.value.onOpen(state.GoodsList)
        state.loading = false
        state.GoodsList.forEach(t => {
          dbAdd(t)
        })
      }
    })
    await wait(500)
  }
}

const onOpenDialog = () => {
  mainDialogRef.value.onOpen(state.GoodsList.length > 0 ? state.GoodsList : state.dbList)
}

function wait(t) {
  return new Promise((e) => {
    setTimeout(e, t);
  });
}


/**
 * 初始化db
 */
const initDB = () => {
  let request = indexedDB.open("commissinFlyDB");
  console.log(request, 'request')
  // err
  request.onerror = (event) => {
    console.log("数据库打开/创建报错", event);
  };

  //如果指定的版本号，大于数据库的实际版本号，就会发生数据库升级事件upgradeneeded。
  //升级后自动触发success
  request.onupgradeneeded = (event) => {
    console.log(event, 'event')
    let db = event.target.result;
    //建表 shop,主键为id
    let store = db.createObjectStore("shop", {
      keyPath: "id",
    });
    //新建索引名称、索引所在的属性、配置对象（说明该属性是否允许有重复的值）
    store.createIndex("name", "name", {
      unique: false,
    });
    store.createIndex("age", "age", {
      unique: false,
    });
  };
  // success
  request.onsuccess = (event) => {
    console.log("数据库打开/创建成功", event);
    state.db = event.target.result;
    cursorGetData();
  }
}

/**
 * 通过游标读取数据
 */
const cursorGetData = (searchText) => {
  state.dbList = [];
  var store = state.db
    .transaction("shop", "readwrite") // 事务
    .objectStore("shop"); // 仓库对象
  var request = store.openCursor(); // 指针对象
  // 游标开启成功，逐行读数据
  request.onsuccess = function (e) {
    var cursor = e.target.result;
    if (cursor) {
      state.dbList.push(cursor.value);
      cursor.continue(); // 遍历了存储对象中的所有内容
    }
  }
}

// 清空数据
const handleClear = () => {
  state.db
    .transaction("shop", "readwrite") // 事务
    .objectStore("shop")
    .clear(); // 仓库对象
  state.dbList = []
  state.GoodsList = []
}

/**
 * 添加db数据
 */
function dbAdd(item) {
  let request = state.db
    .transaction(["shop"], "readwrite") // 事务对象
    .objectStore("shop") // 仓库对象
    .put({
      id: `${item.product_id}`,
      ...item,
    })
}
</script>

<style scoped>
.COMMISSION-container-ui {
  z-index: 1000;
  position: fixed;
  bottom: 200px;
  left: 0;
  padding: 10px;
  background: #ffffff;
  border-radius: 0 10px 10px 0;
  box-shadow: 5px 0px 10px rgba(0, 0, 0, 0.2);
}
.Com-button-ui {
  width: 100px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  color: rgb(255, 255, 255);
  background: rgb(255, 86, 40);
  border-radius: 8px;
}
</style>
