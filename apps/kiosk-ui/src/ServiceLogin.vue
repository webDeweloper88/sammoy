<script setup>
import {ref,onMounted,onUnmounted} from 'vue'
import {api} from './api'
import {traceServiceLogin as trace} from './service-login-trace.js'
import TouchKeyboard from './TouchKeyboard.vue'
const pin=ref(''),error=ref(''),busy=ref(false)
const lang=localStorage.getItem('sammoy-ui-language')||'ru'
const tr=(ru,uz,en)=>({ru,uz,en}[lang]||ru)
function traceSurface(event){
 const target=event.target.closest('.primary')?'submit':event.target.closest('.touch-keyboard')?'keyboard':event.target.closest('input')?'pin':'other'
 trace('surface-'+event.type.slice(7),event.pointerType,undefined,{primary:event.isPrimary,target})
}
function visibility(){trace(document.hidden?'hidden':'shown')}
const pointerEvents=['pointerdown','pointerup','pointercancel']
let timer,expiresAt
function armTimeout(){clearTimeout(timer);timer=setTimeout(()=>location.replace('/wash'),Math.max(0,expiresAt-Date.now()))}
onMounted(()=>{pointerEvents.forEach(type=>document.addEventListener(type,traceSurface,true));document.addEventListener('visibilitychange',visibility);trace('open');sessionStorage.removeItem('sammoy-owner-token');expiresAt=Date.now()+45000;armTimeout()})
onUnmounted(()=>{clearTimeout(timer);pointerEvents.forEach(type=>document.removeEventListener(type,traceSurface,true));document.removeEventListener('visibilitychange',visibility)})
function back(){location.replace('/wash')}
let press=null,lastPointerSubmit=-Infinity
function pressStart(event){
 trace('down',event.pointerType,undefined,{primary:event.isPrimary})
 if(event.isPrimary&&event.button===0)press=event.pointerId
}
function pressCancel(event){trace('cancel',event.pointerType);press=null}
function pressEnd(event){
 trace('up',event.pointerType,undefined,{primary:event.isPrimary})
 const started=press===event.pointerId;press=null
 if(!started||!event.isPrimary||event.button!==0)return
 const box=event.currentTarget.getBoundingClientRect()
 if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)return
 lastPointerSubmit=performance.now();enter()
}
function clickEnter(event){
 trace('click')
 if(event.detail>0&&performance.now()-lastPointerSubmit<1000)return
 enter()
}
async function enter(){
 if(busy.value)return
 error.value=''
 if(!/^[0-9]{4,12}$/.test(pin.value)){error.value=tr('Введите PIN: от 4 до 12 цифр.','PIN kiriting: 4 dan 12 tagacha raqam.','Enter a PIN of 4 to 12 digits.');return}
 if(!sessionStorage.getItem('sammoy-service-challenge')){error.value=tr('Приложите карту снова.','Kartani qayta qo‘ying.','Present the card again.');return}
 trace('submit');busy.value=true;clearTimeout(timer)
 try{
  const result=await api('/api/auth/service-pin',{method:'POST',signal:AbortSignal.timeout(10000),body:JSON.stringify({challenge:sessionStorage.getItem('sammoy-service-challenge')||'',pin:pin.value})})
  trace('success');sessionStorage.removeItem('sammoy-service-challenge');sessionStorage.setItem('sammoy-owner-token',result.access_token);sessionStorage.setItem('sammoy-service-session','1');location.replace('/owner/site')
 }catch(e){
  trace('error',undefined,e.status||0)
  error.value=e.status?e.message:tr('Нет ответа от поста. Проверьте связь и повторите вход.','Postdan javob yo‘q. Aloqani tekshiring va qayta kiring.','No response from the station. Check the connection and try again.')
  if(e.status===403)pin.value=''
  busy.value=false;armTimeout()
 }
}
</script>
<template><main class="shell access-shell"><form class="card login" novalidate :aria-busy="busy" @submit.prevent="enter"><h1>{{tr('Вход Owner по карте','Owner karta orqali kirish','Owner card sign-in')}}</h1><label>PIN (4–12)<input v-model="pin" :readonly="busy" type="password" inputmode="numeric" data-keyboard="pin" maxlength="12" autocomplete="off" /></label><p role="alert" aria-live="polite">{{error}}</p><button type="button" class="primary" @pointerdown="pressStart" @pointerup="pressEnd" @pointercancel="pressCancel" @click="clickEnter" :disabled="busy">{{busy?tr('Проверяем PIN…','PIN tekshirilmoqda…','Checking PIN…'):tr('Войти','Kirish','Sign in')}}</button><button type="button" :disabled="busy" @click="back">{{tr('На экран мойки','Yuvish ekraniga','Return to wash')}}</button></form><TouchKeyboard :language="lang"/></main></template>
<style scoped>
/* A finger moving within the sign-in button must not start page scrolling. */
button.primary { touch-action: none; }
</style>
