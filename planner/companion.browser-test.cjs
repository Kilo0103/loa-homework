const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8772','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;
try{await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const width of [1280,390,320]){
 const page=await browser.newPage({viewport:{width,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8772/planner/');
 await page.getByRole('button',{name:'+ 캐릭터',exact:true}).click();await page.locator('#add-form [data-field=name]').fill('동료 계산');await page.locator('#add-form [data-field=level]').fill('1710');await page.locator('#add-form [data-field=power]').fill('1000');await page.locator('#add-form [data-field=story]').check();await page.locator('#add-form button[type=submit]').click();await page.locator('#back-detail').click();await page.locator('.companion-disclosure>summary').click();
 await page.locator('#companion-summary [name=growth]').fill('8770861');await page.locator('#companion-summary [name=awakening]').fill('1250');await page.locator('#companion-summary form button').click();
 const boardBefore=await page.evaluate(()=>localStorage.getItem('loa-planner-v2'));
 await page.getByRole('link',{name:'동료 효율표',exact:true}).click();assert.equal(await page.locator('#companion-stock [name=growth]').inputValue(),'8770861');
 await page.locator('#cp-add').click();const plan=page.locator('#cp-plans form');
 await plan.locator('[name=name]').fill('니나브');await plan.locator('[name=grade]').selectOption('legendary');await plan.locator('[name=current]').fill('1');await plan.locator('[name=target]').fill('150');await plan.locator('[name=confirmed]').check();await plan.locator('[name=apConfirmed]').check();await plan.locator('[name=selected]').check();await plan.locator('[name=combatRole]').selectOption('dealer');await plan.locator('[name=combatNote]').fill('실제 태그 메모');await plan.getByRole('button',{name:'목표 저장'}).click();
 await page.locator('#cp-total').getByText('성장 8,770,861개 · 각성 1,250개',{exact:false}).waitFor();await page.locator('#cp-total').getByText('현재 보유량 충족').waitFor();
 assert.equal(await page.locator('#cp-total').getByText('캐릭터 P 변화 미확인',{exact:false}).count(),1);
 await page.locator('#cp-char-details summary').click();await page.locator('#cp-chars [name=orb]').fill('0');await page.locator('#cp-chars [name=baseRate]').fill('10');await page.locator('#cp-chars [name=confirmed]').check();await page.locator('#cp-chars form button').click();await page.locator('#cp-total').getByText('합계 +3.6364 P',{exact:false}).waitFor();
 await page.locator('#cp-goal-details summary').click();await page.locator('#companion-goals [name=recruit]').check();await page.locator('#companion-goals [name=stage]').fill('400');await page.locator('#companion-goals [name=target]').fill('500');await page.locator('#companion-goals form button').click();
 await page.reload();assert.equal(await page.locator('#companion-goals [name=recruit]').isChecked(),true);assert.equal(await page.locator('#companion-goals [name=stage]').inputValue(),'400');assert.equal(await page.locator('#cp-plans [name=combatNote]').inputValue(),'실제 태그 메모');
 assert.equal(await page.evaluate(()=>localStorage.getItem('loa-planner-v2')),boardBefore);assert.equal(await page.locator('a[href^="http"]').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
 await page.getByRole('link',{name:'숙제 현황',exact:true}).click();await page.locator('.companion-disclosure>summary').click();await page.locator('#companion-summary').getByText('계획 1명 · 내실 체크 1/',{exact:false}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('link',{name:'성장 효율',exact:true}).click();assert.equal(await page.locator('#cp-plans').count(),0);assert.equal(await page.getByRole('link',{name:'동료 효율표',exact:true}).count(),1);assert.deepEqual(errors,[]);
 await page.close();console.log('PASS companion '+width+'px: shared dashboard stock, milestones, manual P factors, goals, reload, unchanged original state, no solver insertion/overflow/errors');
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
