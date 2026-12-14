import {chromium} from 'playwright';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:5222',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5222','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<80;i++){try{await fetch(origin);break}catch{await new Promise(r=>setTimeout(r,100))}}
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let statusCalls=0,holdPolling=false,pollHeld=false,release,pollStartedResolve;const pollStarted=new Promise(r=>pollStartedResolve=r);
 let holdNextStatus=false,holdCheck=false,releaseNextStatus,releaseCheck,nextStatusStartedResolve,checkStartedResolve;const nextStatusStarted=new Promise(r=>nextStatusStartedResolve=r),checkStarted=new Promise(r=>checkStartedResolve=r);
 const network={interfaces:[{interface:'eth0',address:'10.10.10.7',connected:true},{interface:'wlan0',address:'192.168.43.8',gateway:'192.168.43.1',connected:true}],temporary_wifi:{ssid:'Phone'},pending:null};
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;let data={ok:true};
  if(path==='/api/commissioning/state')data={complete:false};
  else if(path==='/api/commissioning/status'){if(holdNextStatus){holdNextStatus=false;nextStatusStartedResolve();await new Promise(r=>releaseNextStatus=r)}data={commissioning:{complete:false},hardware:{complete:true},io_ready:true,site:{site_code:'TEST',post_no:1,gateway_url:'https://pay.labrix.uz'},license:{locked:false}};}
  else if(path==='/api/wash/state')data={state:{creditSum:0},parameters:{topUpBonus:{enabled:false,percent:10}}};
  else if(path==='/api/commissioning/board')data={selection:{board_id:'cubie-a7a',confirmed:true},profiles:[{id:'cubie-a7a',name:'Radxa Cubie A7A'}],detection:{suggested_board:'cubie-a7a'}};
  else if(path==='/api/commissioning/network/status'){
   statusCalls++;if(holdPolling&&!pollHeld){pollHeld=true;pollStartedResolve();await new Promise(r=>release=r)}data=network;
  }else if(path==='/api/commissioning/internet'){if(holdCheck){holdCheck=false;checkStartedResolve();await new Promise(r=>releaseCheck=r)}data={reachable:true};}
  else if(path==='/api/commissioning/wallet')data={configuration:{enabled:false,local_post:1,primary_post:1,peer_urls:{}}};
  await route.fulfill({json:data});
 });
 await page.goto(origin+'/install');const next=page.getByRole('button',{name:'Продолжить',exact:true});await next.waitFor();const field=page.getByLabel('Код активации поста',{exact:true});await field.fill('ABCD-1234-EF56-7890');const done=page.getByRole('button',{name:'Готово ✓',exact:true});if(await done.isVisible())await done.click();
 await page.getByText('Сервер активации доступен',{exact:true}).waitFor();holdPolling=true;
 await pollStarted;
 assert(await next.isEnabled(),'Background Wi-Fi poll must not disable Continue');assert(await page.getByRole('button',{name:'Проверить интернет',exact:true}).isEnabled());assert.equal(await field.inputValue(),'ABCD-1234-EF56-7890');
 await next.click();await page.getByRole('button',{name:'Настроить общий кошелёк',exact:true}).waitFor();release();await page.waitForTimeout(300);assert.equal(await page.locator('.temporary-internet').count(),0);assert.deepEqual(errors,[]);
 await page.reload();await page.getByText('Сервер активации доступен',{exact:true}).waitFor();holdNextStatus=true;await next.click();await nextStatusStarted;holdCheck=true;await page.getByRole('button',{name:'Проверить интернет',exact:true}).click();await checkStarted;releaseNextStatus();await page.getByRole('button',{name:'Настроить общий кошелёк',exact:true}).waitFor();assert(await page.getByRole('button',{name:'Назад',exact:true}).isEnabled());assert(await next.isEnabled(),'Unmounted Wi-Fi action must not lock wallet step');releaseCheck();await page.waitForTimeout(300);assert.deepEqual(errors,[]);
 console.log('PASS: slow Wi-Fi polling preserves activation input, keeps controls clickable and does not interrupt navigation');
}finally{await browser?.close();server.kill()}
