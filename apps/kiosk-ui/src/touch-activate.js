// Touchscreens can report a second contact, suppressing the synthetic click.
// Accept one primary contact released inside the same control. Mouse and
// keyboard activation continue through click; never execute both paths.
const states=new WeakMap()
export const touchActivate={
 mounted(element,binding){
  const state={action:binding.value,press:null,suppressUntil:-Infinity}
  const enabled=()=>!element.disabled
  state.down=event=>{
   if(!enabled()||!['touch','pen'].includes(event.pointerType)||event.button!==0)return
   if(!event.isPrimary){state.suppressUntil=performance.now()+1000;return}
   state.press=event.pointerId
   element.setPointerCapture(event.pointerId)
  }
  state.up=event=>{
   if(state.press!==event.pointerId)return
   state.press=null;state.suppressUntil=performance.now()+1000
   const box=element.getBoundingClientRect()
   if(enabled()&&event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom)state.action()
  }
  state.cancel=event=>{
   if(state.press!==event.pointerId)return
   state.press=null;state.suppressUntil=performance.now()+1000
  }
  state.click=event=>{
   event.preventDefault()
   if(!enabled()||(event.detail>0&&performance.now()<state.suppressUntil))return
   state.action()
  }
  for(const [name,handler] of [['pointerdown',state.down],['pointerup',state.up],['pointercancel',state.cancel],['click',state.click]])element.addEventListener(name,handler)
  states.set(element,state)
 },
 updated(element,binding){const state=states.get(element);if(state)state.action=binding.value},
 unmounted(element){
  const state=states.get(element);if(!state)return
  for(const [name,handler] of [['pointerdown',state.down],['pointerup',state.up],['pointercancel',state.cancel],['click',state.click]])element.removeEventListener(name,handler)
  states.delete(element)
 }
}
