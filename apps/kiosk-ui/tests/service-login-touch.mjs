import {chromium} from 'playwright';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
async function ghostTap(page,locator){
 const box=await locator.boundingBox(),cdp=await page.context().newCDPSession(page);
 const finger={id:1,x:box.x+box.width/2,y:box.y+box.height/2},ghost={id:2,x:box.x+box.width/2+3,y:box.y+box.height/2+3};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,ghost]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[finger]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
const origin='http://127.0.0.1:5218',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5218'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<100;i++){try{await fetch(origin);break}catch{await new Promise(r=>setTimeout(r,100))}}
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height] of [[1080,1920],[1920,1080],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(5000);let calls=0;
  await page.addInitScript(()=>sessionStorage.setItem('sammoy-service-challenge','test-challenge'));
  await page.route('**/api/auth/service-pin',async route=>{calls++;await new Promise(r=>setTimeout(r,500));return route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({detail:'service_pin_invalid'})})});
  for(let cycle=0;cycle<3;cycle++){
   await page.goto(origin+'/service-login');const submit=page.getByRole('button',{name:'Войти',exact:true}),pad=page.locator('.service-pin-pad');
   const initial=await submit.boundingBox();assert(initial.y>=0&&initial.y+initial.height<=height,'Submit visible without closing keypad');
   await submit.tap();await page.getByRole('alert').filter({hasText:'от 4 до 12'}).waitFor();assert.equal(calls,cycle);
   assert.deepEqual(await submit.boundingBox(),initial,'Validation does not move submit');
   if(cycle===0){
    const box=await pad.getByRole('button',{name:'4',exact:true}).boundingBox(),cdp=await page.context().newCDPSession(page);
    for(const cancel of [true,false]){
     const point={x:box.x+box.width/2,y:box.y+box.height/2};
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
     if(cancel)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
     else{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width+10,y:point.y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }
     assert.equal(await page.locator('input').inputValue(),'','Cancelled or outside release must not enter a digit');
    }
    await cdp.detach();
   }
   for(const digit of ['1','2','3'])await pad.getByRole('button',{name:digit,exact:true}).tap();
   await ghostTap(page,pad.getByRole('button',{name:'4',exact:true}));
   assert.equal(await page.locator('input').inputValue(),'1234');assert.equal(await page.locator('.touch-keyboard').count(),0);
   assert.deepEqual(await submit.boundingBox(),initial,'PIN entry does not move submit');
   await ghostTap(page,submit);await page.getByRole('button',{name:'Проверяем PIN…',exact:true}).waitFor();
   assert(await page.getByRole('button',{name:'Проверяем PIN…',exact:true}).isDisabled());
   await page.getByRole('alert').filter({hasText:'Неверный PIN'}).waitFor();assert.equal(calls,cycle+1);
   assert.deepEqual(await submit.boundingBox(),initial,'Server error does not move submit');
   const trace=await page.evaluate(()=>JSON.parse(localStorage.getItem('sammoy-service-login-trace')));
   assert(trace.some(row=>row.event==='error'&&row.status===403));
   assert(trace.every(row=>Object.keys(row).every(key=>['time','event','pointer','status','primary','target'].includes(key))));
  }
  await page.close();
 }
 for(const outcome of ['network','success','keyboard','mouse']){
  const page=await browser.newPage({viewport:{width:1080,height:1920},hasTouch:true});page.setDefaultTimeout(5000);
  await page.addInitScript(()=>sessionStorage.setItem('sammoy-service-challenge','test-challenge'));
  await page.route('**/api/auth/service-pin',r=>outcome==='network'?r.abort('failed'):r.fulfill({contentType:'application/json',body:JSON.stringify({access_token:'fixture-token'})}));
  await page.route('**/owner/site',r=>r.fulfill({contentType:'text/html',body:'Owner destination'}));
  await page.goto(origin+'/service-login');await page.locator('input').fill('1234');
  if(outcome==='keyboard')await page.locator('input').press('Enter');
  else if(outcome==='mouse')await page.getByRole('button',{name:'Войти',exact:true}).click();
  else await page.getByRole('button',{name:'Войти',exact:true}).tap();
  if(outcome!=='network'){await page.waitForURL('**/owner/site');assert.equal(await page.evaluate(()=>sessionStorage.getItem('sammoy-owner-token')),'fixture-token')}
  else{await page.getByRole('alert').filter({hasText:'Нет ответа от поста'}).waitFor();assert(await page.getByRole('button',{name:'Войти',exact:true}).isEnabled())}
  await page.close();
 }
 console.log('PASS fixed PIN pad: 3 repeated entries across portrait/landscape/mobile, stable submit position, ghost contacts ignored, one request per touch, cancellation/outside release, validation/network errors, keyboard and mouse');
}finally{await browser?.close();server.kill()}
