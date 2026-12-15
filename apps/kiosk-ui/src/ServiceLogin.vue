<script setup>
import {ref,onMounted,onUnmounted} from 'vue'
import {api} from './api'
import {touchActivate as vTouchActivate} from './touch-activate.js'
import {traceServiceLogin as trace} from './service-login-trace.js'
const pin=ref(''),error=ref(''),busy=ref(false)
const lang=localStorage.getItem('sammoy-ui-language')||'ru'
const tr=(ru,uz,en)=>({ru,uz,en}[lang]||ru)
function traceSurface(event){
 const target=event.target.closest('.primary')?'submit':event.target.closest('.service-pin-pad')?'keyboard':event.target.closest('input')?'pin':'other'
 trace('surface-'+event.type.slice(7),event.pointerType,undefined,{primary:event.isPrimary,target})
}
function visibility(){trace(document.hidden?'hidden':'shown')}
const pointerEvents=['pointerdown','pointerup','pointercancel']
let timer,expiresAt
function armTimeout(){clearTimeout(timer);timer=setTimeout(()=>location.replace('/wash'),Math.max(0,expiresAt-Date.now()))}
onMounted(()=>{pointerEvents.forEach(type=>document.addEventListener(type,traceSurface,true));document.addEventListener('visibilitychange',visibility);trace('open');sessionStorage.removeItem('sammoy-owner-token');expiresAt=Date.now()+45000;armTimeout()})
onUnmounted(()=>{clearTimeout(timer);pointerEvents.forEach(type=>document.removeEventListener(type,traceSurface,true));document.removeEventListener('visibilitychange',visibility)})
function digit(value){if(!busy.value&&pin.value.length<12){pin.value+=value;error.value=''}}
function erase(){if(!busy.value){pin.value=pin.value.slice(0,-1);error.value=''}}
function clear(){if(!busy.value){pin.value='';error.value=''}}
function back(){location.replace('/wash')}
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
<template>
 <main class="shell access-shell service-login-shell">
  <form class="card login service-pin-form" novalidate :aria-busy="busy" @submit.prevent="enter">
   <h1>{{tr('Вход Owner по карте','Owner karta orqali kirish','Owner card sign-in')}}</h1>
   <label>PIN (4–12)<input v-model="pin" :readonly="busy" type="password" inputmode="none" maxlength="12" autocomplete="off" /></label>
   <div class="service-pin-pad" role="group" :aria-label="tr('Цифровая клавиатура','Raqamli klaviatura','Numeric keypad')">
    <button v-for="number in ['1','2','3','4','5','6','7','8','9']" :key="number" type="button" :disabled="busy" v-touch-activate="()=>digit(number)">{{number}}</button>
    <button type="button" :disabled="busy" :aria-label="tr('Стереть цифру','Raqamni o‘chirish','Backspace')" v-touch-activate="erase">⌫</button>
    <button type="button" :disabled="busy" v-touch-activate="()=>digit('0')">0</button>
    <button type="button" :disabled="busy" v-touch-activate="clear">{{tr('Очистить','Tozalash','Clear')}}</button>
   </div>
   <p class="service-pin-message" role="alert" aria-live="polite">{{error}}</p>
   <button type="submit" class="primary" v-touch-activate="enter" :disabled="busy">{{busy?tr('Проверяем PIN…','PIN tekshirilmoqda…','Checking PIN…'):tr('Войти','Kirish','Sign in')}}</button>
   <button type="button" :disabled="busy" v-touch-activate="back">{{tr('На экран мойки','Yuvish ekraniga','Return to wash')}}</button>
  </form>
 </main>
</template>
<style scoped>
.service-login-shell { max-width:640px; padding:24px 16px; }
.service-pin-form { gap:16px; padding:24px; }
.service-pin-form h1 { font-size:28px; line-height:1.25; margin:0; }
.service-pin-pad { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.service-pin-pad button { touch-action:none; min-height:64px; font-size:28px; border:1px solid var(--border); border-radius:4px; background:#eef1f5; color:#20252c; }
.service-pin-pad button:last-child { font-size:16px; }
.service-pin-pad button:active { background:#d9e8fb; }
.service-pin-message { height:48px; overflow:auto; margin:0; color:#92232b; font-size:16px; line-height:24px; }
.service-pin-form>button { touch-action:none; }
.service-pin-form>.primary { margin-top:0; }
@media(min-height:1000px) { .service-login-shell { padding-top:48px; } .service-pin-pad button { touch-action:none; min-height:80px; } }
</style>
