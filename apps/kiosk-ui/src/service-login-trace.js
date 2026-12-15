const key='sammoy-service-login-trace'
const events=new Set(['open','down','up','cancel','click','submit','success','error'])
export function readServiceLoginTrace(){
 try{
  const rows=JSON.parse(localStorage.getItem(key)||'[]')
  return Array.isArray(rows)?rows.filter(row=>events.has(row.event)&&Number.isFinite(row.time)&&row.time>Date.now()-86400000).slice(-32).map(row=>({time:row.time,event:row.event,...(['touch','mouse','pen'].includes(row.pointer)?{pointer:row.pointer}:{}),...(Number.isInteger(row.status)?{status:row.status}:{})})):[]
 }catch{return []}
}
export function traceServiceLogin(event,pointer,status){
 if(!events.has(event))return
 try{localStorage.setItem(key,JSON.stringify([...readServiceLoginTrace(),{time:Date.now(),event,pointer,status}].slice(-32)))}catch{}
}
