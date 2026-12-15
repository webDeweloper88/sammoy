const key='sammoy-service-login-trace'
const events=new Set(['open','down','up','cancel','click','submit','success','error','surface-down','surface-up','surface-cancel','hidden','shown'])
export function readServiceLoginTrace(){
 try{
  const rows=JSON.parse(localStorage.getItem(key)||'[]')
  return Array.isArray(rows)?rows.filter(row=>events.has(row.event)&&Number.isFinite(row.time)&&row.time>Date.now()-86400000).slice(-32).map(row=>({time:row.time,event:row.event,...(['touch','mouse','pen'].includes(row.pointer)?{pointer:row.pointer}:{}),...(Number.isInteger(row.status)?{status:row.status}:{}),...(typeof row.primary==='boolean'?{primary:row.primary}:{}),...(['submit','pin','keyboard','other'].includes(row.target)?{target:row.target}:{})})):[]
 }catch{return []}
}
export function traceServiceLogin(event,pointer,status,details={}){
 if(!events.has(event))return
 try{localStorage.setItem(key,JSON.stringify([...readServiceLoginTrace(),{time:Date.now(),event,pointer,status,...details}].slice(-32)))}catch{}
}
