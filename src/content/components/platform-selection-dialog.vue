<template>
  <div v-if="state.isShowMainDialog"
       class="direct-fly-background"
       @click="state.isShowMainDialog = false"
  >
    <div class="main-content-con" style="height: 300px" @click.stop="() => {}">
      <div style="font-size: 14px">请选择以下平台进行比佣</div>
      <div style="display: flex;margin-top: 12px">
        <div>
          <label for="checkbox" disabled>蝉选</label>
          <input type="checkbox" id="checkbox" v-model="state.isChecked" disabled>
        </div>
        <div style="margin-left: 8px">
          <label for="checkbox" disabled>寻鱼</label>
          <input type="checkbox" id="checkbox" v-model="state.isChecked" disabled>
        </div>
        <div style="margin-left: 8px">
          <label for="checkbox" disabled>抖老板</label>
          <input type="checkbox" id="checkbox" v-model="state.isChecked" disabled>
        </div>
        <div style="margin-left: 8px;cursor: pointer;">
          <label for="checkbox">猿推推</label>
          <input type="checkbox" id="checkbox" v-model="state.isChecked1">
        </div>
        <div style="margin-left: 8px;cursor: pointer;">
          <label for="checkbox">云元素</label>
          <input type="checkbox" id="checkbox" v-model="state.isChecked3">
        </div>
<!--        <div style="margin-left: 8px;cursor: pointer;">-->
<!--          <label for="checkbox">达多多</label>-->
<!--          <input type="checkbox" id="checkbox" v-model="state.isChecked2">-->
<!--        </div>-->
      </div>
      <div style="font-size: 12px;margin-top: 12px">注：平台越多所花的时间越长</div>
      <div class="Com-button-ui" style="margin-top: 12px" @click="onSubmit">继续</div>
    </div>
  </div>
</template>
<script setup>
import {reactive} from "vue";

const state = reactive({
  isShowMainDialog: false,
  GoodsList: [],
  selectGoodsList: [],
  isChecked: true,
  isChecked1: false,
  isChecked2: false,
  isChecked3: true, //蜗牛团
})

const emit = defineEmits(['ok'])

const onOpen = () => {
  state.isShowMainDialog = true
}

const onClose = () => {
  state.isShowMainDialog = false
}

const onSubmit = () => {
  onClose()
  emit('ok', state.isChecked1, state.isChecked2, state.isChecked3)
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
</style>
