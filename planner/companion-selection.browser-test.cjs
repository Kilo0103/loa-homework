const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8773','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;
try{await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const width of [1280,390,320]){
 const page=await browser.newPage({viewport:{width,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8773/planner/companion.html');
 const f=page.locator('#cp-selection-form'),o=page.locator('#cp-selection-output');await f.locator('[name=playerRole]').selectOption('dealer');await f.locator('[name=goal]').selectOption('healing');await f.locator('[name=owned][value=아델]').check();await f.locator('[name="lv:아델"]').fill('25');await f.locator('[name=owned][value=아르노]').check();await f.locator('[name=team][value=아델]').check();await f.locator('[name=offers][value=아델]').check();await f.locator('[name=offers][value=에아달린]').check();await f.locator('[name=offers][value=라하르트]').check();
 await f.getByRole('button',{name:'보유·선택 후보 저장 및 추천'}).click();await o.getByText('보유 동료 전체 목록과 실제 선택권 후보를 확인',{exact:false}).waitFor();
 await f.locator('[name=ownedConfirmed]').check();await f.locator('[name=offersConfirmed]').check();await f.getByRole('button',{name:'보유·선택 후보 저장 및 추천'}).click();await o.getByText('우선 후보: 에아달린',{exact:true}).waitFor();assert.equal(await o.getByText('니나브').count(),0);
 await f.locator('[name=goal]').selectOption('counter');await f.getByRole('button',{name:'보유·선택 후보 저장 및 추천'}).click();await o.getByText('우선 후보: 라하르트',{exact:true}).waitFor();
 const dup=o.locator('[data-duplicate=아델]');await dup.locator('[name=amount]').fill('25');await dup.locator('[name=binding]').selectOption('specific');await dup.locator('[name=confirmed]').check();await dup.getByRole('button').click();await o.getByText('확인된 각성 비약 25개 · 전용',{exact:true}).waitFor();
 assert.equal(await page.locator('#companion-stock [name=awakening]').inputValue(),'0');
 await page.reload();assert.equal(await f.locator('[name=owned][value=아델]').isChecked(),true);assert.equal(await f.locator('[name="lv:아델"]').inputValue(),'25');await o.getByText('우선 후보: 라하르트',{exact:true}).waitFor();
 await f.locator('[name=customName]').fill('사용자 실제 후보');await f.locator('#cp-custom-add').click();await f.locator('[name=offersConfirmed]').check();await f.getByRole('button',{name:'보유·선택 후보 저장 및 추천'}).click();await o.getByText('사용자 실제 후보 · 미확인',{exact:true}).waitFor();
 assert.equal(await page.locator('a[href^="http"]').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await page.close();console.log('PASS companion selection '+width+'px: actual ownership and ticket consent, goal changes, owned level, duplicate no inventory mutation, custom unknown, persistence, no overflow/errors');
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
