<template>
  <div
    v-if="state.isShowMainDialog"
    class="direct-fly-background"
    @click="state.isShowMainDialog = false"
  >
    <div class="main-content-con" @click.stop="() => {}">
      <div style="height: 200px">
        <div style="font-size: 16px">寻鱼登录</div>
        <div style="margin-top: 12px">
          <span>账号：</span>
          <input v-model="state.phone" placeholder="请输入账号" />
        </div>
        <div style="margin-top: 12px">
          <span>密码：</span>
          <input type="password" v-model="state.password" placeholder="请输入密码" />
        </div>
      </div>
      <div class="Com-button-ui" @click="onSubmit">登录</div>
    </div>
  </div>
</template>
<script setup>
import {ref, computed, reactive, onMounted} from 'vue'
// 接受父组件传递的方法
const emit = defineEmits(['handleClear'])
// 接收父组件传递的参数
const props = defineProps(['visible'])
const state = reactive({
  isShowMainDialog: false,
  promiseFunc: null,
  phone: '',
  password: '',
  sign: ''
})

onMounted(() => {
})

const onOpen = () => {
  state.isShowMainDialog = true
  return new Promise((resolve, reject) => {
    state.promiseFunc = resolve
  })
}

const onClose = () => {
  state.isShowMainDialog = false
}

const onSubmit = () => {
  chrome.runtime.sendMessage({
    action: 'goOnLoginXunYu',
    data: {
      phone: state.phone,
      password: state.password
    }
  }, (response) => {
    console.log(response, 'response')
    if (response?.code === 10001) {
      state.sign = response?.data?.sign
      sessionStorage.setItem('xunyu_sign', state.sign)
      alert('登录成功，点击后继续')
      onClose()
      state.promiseFunc(state.sign)
    } else {
      alert(response?.msg)
    }
  })
  // onClose()
}

const handleClear = () => {
  emit('handleClear')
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
  background: #FFF;
  padding: 16px;
  margin: 0 auto;
  border-radius: 12px;
  box-shadow: 0px 2px 12px 0px rgba(0, 0, 0, 0.17)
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
