import {chromium} from 'playwright';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:5218',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5218'],{stdio:'ignore'});let browser;
try{
for(let i=0;i<100;i++){try{await fetch(origin);break}catch{await new Promise(r=>setTimeout(r,100))}}
browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
for(const closeKeyboard of [false,true,'jitter']){
 const page=await browser.newPage({viewport:{width:1080,height:1920},hasTouch:true});let calls=0;
 await page.addInitScript(()=>sessionStorage.setItem('sammoy-service-challenge','test-challenge'));
 await page.route('**/api/auth/service-pin',async r=>{calls++;await new Promise(resolve=>setTimeout(resolve,600));await r.fulfill({status:403,contentType:'application/json',body:JSON.stringify({detail:'service_pin_invalid'})})});
 page.setDefaultTimeout(5000);await page.goto(origin+'/service-login');await page.locator('input').tap();
 for(const key of ['1','2','3','4'])await page.locator('.touch-keyboard').getByRole('button',{name:key,exact:true}).tap();
 if(closeKeyboard)await page.getByRole('button',{name:'Готово ✓',exact:true}).tap();
 const submit=page.getByRole('button',{name:'Войти',exact:true});
 if(closeKeyboard==='jitter'){
  const box=await submit.boundingBox(),cdp=await page.context().newCDPSession(page);
  const point={x:box.x+box.width/2,y:box.y+8};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y+36}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else await submit.tap();
 await page.getByRole('button',{name:'Проверяем PIN…',exact:true}).waitFor();
 assert(await page.getByRole('button',{name:'Проверяем PIN…',exact:true}).isDisabled());
 await page.waitForTimeout(900);assert.equal(calls,1,`One tap must submit, keyboard closed=${closeKeyboard}`);
 assert.match(await page.getByRole('alert').innerText(),/Неверный PIN/);
 const trace=await page.evaluate(()=>JSON.parse(localStorage.getItem('sammoy-service-login-trace')));
 assert.equal(trace.filter(row=>row.event==='submit').length,1);
 assert(trace.some(row=>row.event==='error'&&row.status===403));
 assert(!JSON.stringify(trace).includes('1234'));assert(!JSON.stringify(trace).includes('test-challenge'));
 await page.getByRole('button',{name:'Войти',exact:true}).tap();
 assert.match(await page.getByRole('alert').innerText(),/от 4 до 12/);assert.equal(calls,1);
 await page.close();
}
for(const outcome of ['network','success','keyboard','mouse']){
 const page=await browser.newPage({viewport:{width:1080,height:1920},hasTouch:true});
 await page.addInitScript(()=>sessionStorage.setItem('sammoy-service-challenge','test-challenge'));
 await page.route('**/api/auth/service-pin',r=>outcome==='network'?r.abort('failed'):r.fulfill({contentType:'application/json',body:JSON.stringify({access_token:'fixture-token'})}));
 await page.route('**/owner/site',r=>r.fulfill({contentType:'text/html',body:'Owner destination'}));
 page.setDefaultTimeout(5000);await page.goto(origin+'/service-login');await page.locator('input').fill('1234');
 if(outcome==='keyboard')await page.locator('input').press('Enter');
 else if(outcome==='mouse')await page.getByRole('button',{name:'Войти',exact:true}).click();
 else await page.getByRole('button',{name:'Войти',exact:true}).tap();
 if(outcome!=='network'){
  await page.waitForURL('**/owner/site');assert.equal(await page.evaluate(()=>sessionStorage.getItem('sammoy-owner-token')),'fixture-token');
 }else{
  await page.getByRole('alert').filter({hasText:'Нет ответа от поста'}).waitFor();
  assert(await page.getByRole('button',{name:'Войти',exact:true}).isEnabled());assert.equal(await page.locator('input').inputValue(),'1234');
 }
 await page.close();
}
console.log('PASS service PIN: touch keypad and one-tap submit with keyboard open/closed');
}finally{await browser?.close();server.kill()}
