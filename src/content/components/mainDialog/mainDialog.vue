<template>
  <div
    v-if="state.isShowMainDialog"
    class="direct-fly-background"
    @click="state.isShowMainDialog = false"
  >
    <div class="main-content-con" @click.stop="() => {}">
      <div style="display: flex;padding-bottom: 12px">
        <div class="Com-button-ui" @click="handleClear">清除数据</div>
        <div class="Com-button-ui" style="margin-left: 12px;width: 120px" @click="handleClearUser">清除寻鱼登录数据</div>
<!--        <div class="Com-button-ui" style="margin-left: 12px;width: 120px" @click="handleClearDddUser">清除达多多登录数据</div>-->
        <div class="Com-button-ui" style="margin-left: 12px" @click="onAllCopy">一键复制链接</div>
        <div class="Com-button-ui" style="margin-left: 12px" @click="onUpload">一键导出</div>
      </div>
      <div style="height: 400px;overflow: auto;white-space:nowrap">
        <table>
          <thead>
          <tr>
            <td class="th-class">
              <el-checkbox :indeterminate="indeterminate" v-model="state.checked" @change="(val) => changeAllBox(val)"></el-checkbox>
              序号
            </td>
            <td class="th-class">商品名称</td>
            <td class="th-class">商品ID</td>
            <td class="th-class">到手价格</td>
            <td class="th-class">商品类目</td>
            <td class="th-class">公开佣金率</td>
            <td class="th-class">蝉选平台佣金率</td>
            <td class="th-class">寻鱼平台佣金率</td>
            <td class="th-class">抖老板平台佣金率</td>
            <td class="th-class">猿推推平台佣金率</td>
            <td class="th-class">云元素平台佣金率</td>
<!--            <td class="th-class">达多多平台佣金率</td>-->
            <td class="th-class" style="background-color: #f2f2f2;padding-left: 12px">操作</td>
          </tr>
          <tr v-for="(item, index) in state.GoodsList" :key="index">
            <td>
              <div style="display: flex;align-items: center;height: 20px">
                <el-checkbox v-model="item.isCheckBox" @change="(val) => changeItemBox(val, item, index)"></el-checkbox>
                {{ index + 1 }}
              </div>
            </td>
            <td>
              <div style="display: flex">
                {{ item.title }}
                <div class="copy-button" @click="onCopyText(item.title)">复制</div>
              </div>
            </td>
            <td>
              <div style="display: flex">
                {{ item.product_id }}
                <div class="copy-button" @click="onCopyText(item.product_id)">复制</div>
              </div>
            </td>
            <td>{{ item.price / 100 }}</td>
            <td>{{ item.categoryName }}</td>
            <td>{{ item.cos_ratio }}%</td>
            <td :style="{
              color: getRatio(item) == item.cx_ratio ? 'red' : ''
            }">{{ item.cx_ratio ? item.cx_ratio + '%' : '-' }}</td>
            <td :style="{
              color: getRatio(item) == item.xunyu_ratio ? 'red' : ''
            }">{{ item.xunyu_ratio ? item.xunyu_ratio + '%' : '-' }}</td>
            <td :style="{
              color: getRatio(item) == item.dlb_ratio ? 'red' : ''
            }">{{ item.dlb_ratio ? item.dlb_ratio + '%' : '-' }}</td>
            <td :style="{
              color: getRatio(item) == item.ytt_ratio ? 'red' : ''
            }">{{ item.ytt_ratio ? item.ytt_ratio + '%' : '-' }}</td>
            <td :style="{
              color: getRatio(item) == item.yunYuanSu_ratio ? 'red' : ''
            }">{{ item.yunYuanSu_ratio ? item.yunYuanSu_ratio + '%' : '-' }}</td>
<!--            <td :style="{-->
<!--              color: getRatio(item) == item.daDuoDuo_ratio ? 'red' : ''-->
<!--            }">{{ item.daDuoDuo_ratio ? item.daDuoDuo_ratio + '%' : '-' }}</td>-->
            <td style="padding-left: 12px;color: blue;cursor: pointer;" @click="onCopy(item)">复制最高佣链接</td>
          </tr>
          </thead>
        </table>
        <div>
          版本号：3.0.1（新增类目）
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import {ref, computed, reactive, onMounted} from 'vue'
import { apiReqs } from '@/api'
// 接受父组件传递的方法
const emit = defineEmits(['onClose', 'handleClear'])
// 接收父组件传递的参数
const props = defineProps(['visible'])
const state = reactive({
  isShowMainDialog: false,
  GoodsList: [],
  selectGoodsList: [],
  checked: true
})

onMounted(() => {
  // initDB()
})

const indeterminate = computed(() => {
  if (state.selectGoodsList.length < state.GoodsList.length && state.selectGoodsList.length !== 0) {
    return true
  }
  return false
})

const onOpen = (GoodsList) => {
  state.GoodsList = GoodsList
  state.selectGoodsList = JSON.parse(JSON.stringify(GoodsList))
  state.isShowMainDialog = true
}

const onclose = () => {
  state.isShowMainDialog = false
}

const onAllCopy = () => {
  const arr = []
  state.selectGoodsList.forEach(item => {
    arr.push(getUrl(item))
  })
  var textarea = document.createElement('textarea');
  textarea.value = arr.join(',');
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  alert('链接已成功复制到剪贴板')
}

const onUpload = () => {
  let csvContent = '商品id,商品标题,到手价,月销,商品类目,最高佣金商品链接,佣金比例\n';
  state.selectGoodsList.forEach((item) => {
    let row = `="${item?.product_id}",${item?.title},${item?.price / 100},${item?.monthly_sale},${item.categoryName},${getUrl(item)},${getRatio(item)}`;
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

  // console.log(csvContent, 'csvContent')
  // const encodedUri = encodeURI(csvContent);
  // console.log(encodedUri, 'encodedUri')
  // const link = document.createElement('a');
  // link.setAttribute('href', url);
  // link.setAttribute('download', `选品车-佣金比对.csv`);
  // document.body.appendChild(link);
  // link.click();
  // document.body.removeChild(link);
}

const onCopyText = (text) => {
  var textarea = document.createElement('textarea')
  textarea.value = text
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
  alert('已成功复制到剪贴板')
}

const onCopy = (item) => {
  var textarea = document.createElement('textarea')
  textarea.value = getUrl(item)
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
  alert('链接已成功复制到剪贴板')
}

const getUrl = (item) => {
  if (item.jx_status !== 2 && !item?.xunyu_ratio && !item?.dlb_ratio) {
    return item?.url
  }
  const arr = [
    {
      key: 'cx_url',
      value: item?.cx_ratio
    },
    {
      key: 'xunyu_url',
      value: item?.xunyu_ratio
    },
    {
      key: 'dlb_url',
      value: item?.dlb_ratio
    },
    {
      key: 'ytt_ratio',
      value: item?.ytt_ratio
    },
    {
      key: 'daDuoDuo_ratio',
      value: item?.daDuoDuo_ratio
    },
    {
      key: 'yunYuanSu_url',
      value: item?.yunYuanSu_ratio
    }
  ]
  const list = [item?.cx_ratio, item?.xunyu_ratio, item?.dlb_ratio, item?.ytt_ratio, item?.daDuoDuo_ratio, item?.yunYuanSu_ratio]
  var max = Math.max(...list)
  var maxIndex = list.indexOf(max)
  return item[arr[maxIndex].key]
}

const getRatio = (item) => {
  if (item.jx_status !== 2 && !item?.xunyu_ratio && !item?.dlb_ratio && !item?.ytt_ratio && !item?.daDuoDuo_ratio && !item?.yunYuanSu_ratio) {
    return item?.cos_ratio
  }
  const list = [item?.cx_ratio, item?.xunyu_ratio, item?.dlb_ratio, item?.ytt_ratio, item?.daDuoDuo_ratio, item?.yunYuanSu_ratio]
  return Math.max(...list)
}

const handleClear = () => {
  state.GoodsList = []
  emit('handleClear')
}

const handleClearUser = () => {
  sessionStorage.removeItem('xunyu_sign')
  onclose()
  alert('清除登录信息成功')
}

const handleClearDddUser = () => {
  sessionStorage.removeItem('daduoduo_sign')
  onclose()
  alert('清除登录信息成功')
}

const changeAllBox = (value) => {
  console.log(value)
  if (value) {
    state.GoodsList.map(t => {
      t.isCheckBox = true
      return t
    })
    state.selectGoodsList = JSON.parse(JSON.stringify(state.GoodsList))
  } else {
    state.GoodsList.map(t => {
      t.isCheckBox = false
      return t
    })
    state.selectGoodsList = []
  }
}

const changeItemBox = (value, item, index) => {
  if (value) {
    state.selectGoodsList.push({
      ...item,
      index: index
    })
    if (state.selectGoodsList.length === state.GoodsList.length) {
      state.checked = true
    }
  } else {
    const i = state.selectGoodsList.findIndex(t => t.product_id === item.product_id)
    state.selectGoodsList.splice(i, 1)
    if (state.selectGoodsList.length !== state.GoodsList.length) {
      state.checked = false
    }
  }
}

const getUrlParams = (url) => {
  let params = {};
  function urlDecode(str) {
    return decodeURIComponent(
      String(str)
        .replace(/%(?![\da-f]{2})/gi, () => {
          return "%25";
        })
        .replace(/\+/g, "%20")
    );
  }
  url.replace(/[?&]+([^=&]+)=([^&]*)/gi, (str, key, value) => {
    params[key] = urlDecode(value);
  });
  return params;
}

const k = () => {
  var e = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split("")
    , t = e.length
    , n = (new Date).getTime().toString(36)
    , r = [];
  r[8] = r[13] = r[18] = r[23] = "_",
    r[14] = "4";
  for (var o, i = 0; i < 36; i++)
    r[i] || (o = 0 | Math.random() * t,
      r[i] = e[19 == i ? 3 & o | 8 : o]);
  return "verify_" + n + "_" + r.join("")
}


const wait = (t) => {
  return new Promise((e) => {
    setTimeout(e, t);
  });
}

defineExpose({
  onOpen
})
</script>

<style scoped>
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
th,
td {
  border: 1px solid #ddd;
  height: 20px !important;
  text-align: left;
}
td:last-child {
  position: sticky;
  right: 0;
  background-color: white;
  z-index: 1;
  border-left: 1px solid #666666;
}
.th-class {
  background-color: #f2f2f2;
}
.direct-fly-background {
  z-index: 100000;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  padding-top: 100px;
}
.main-content-con {
  position: relative;
  width: 900px;
  background: #fff;
  padding: 16px;
  margin: 0 auto;
  border-radius: 12px;
  box-shadow: 0px 2px 12px 0px rgba(0, 0, 0, 0.17);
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
.copy-button {
  width: 36px;
  height: 18px;
  border-radius: 4px;
  background: rgb(255, 86, 40);
  color: #fff;
  font-size: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  margin-left: 8px;
}
</style>
