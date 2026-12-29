const {chromium}=require('playwright');const assert=require('node:assert/strict');const {spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8766','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;try{
 await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 for(const width of [1280,390,320]){
  const page=await browser.newPage({viewport:{width,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8766/planner/');await page.getByRole('button',{name:'+ 캐릭터',exact:true}).click();
  await page.locator('#add-form [data-field=name]').fill('테스트 입력');await page.locator('#add-form [data-field=level]').fill('1710');await page.locator('#add-form [data-field=power]').fill('1099.95');await page.locator('#add-form [data-field=rewardPower]').fill('1099.95');await page.locator('#add-form [data-field=story]').check();await page.locator('#add-form button[type=submit]').click();await page.locator('#back-detail').click();
  await page.getByRole('link',{name:'성장 효율',exact:true}).click();await page.locator('#character').selectOption({label:'테스트 입력'});await page.locator('#manual-start').click();assert.equal(await page.locator('#p').inputValue(),'1099.95');
  await page.locator('#target-mode').selectOption('p');await page.locator('#target').fill('1100');await page.locator('#target').blur();
  await page.locator('#manual-candidate summary').click();await page.getByRole('button',{name:'희귀 투구 비용 입력'}).click();await page.locator('[name=deltaP]').fill('1.29');
  await page.locator('[name=costConfirmed]').check();await page.locator('#add-action').click();await page.locator('#action-results .rank-main').getByText('부족',{exact:false}).waitFor();
  await page.locator('#material-prices summary').click();await page.locator('[data-material="미연마 희귀 투구"]').fill('1');await page.locator('[data-material="실링"]').fill('1500');await page.locator('[data-material="실링"]').blur();await page.locator('#routes .route-final').getByText('1,101.24 P',{exact:false}).waitFor();
  await page.getByRole('button',{name:'황금 나침반',exact:true}).click();await page.getByText('1단계 · 다음 Q 1100',{exact:false}).waitFor();await page.getByRole('button',{name:'지옥',exact:true}).click();await page.locator('#hell').getByText('직접 확인한 무료 보상만',{exact:false}).waitFor();
  await page.getByRole('button',{name:'성장 · 시뮬레이터'}).click();
  await page.getByText('공식 API로 캐릭터 조회 (공용 또는 개인 키)').click();await page.route('https://developer-lostark.game.onstove.com/**',async route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({CharacterName:'테스트 입력',CharacterClassName:'바드',ItemAvgLevel:'1,710.00',CombatPower:'1,099.95',ServerName:'테스트'})}));
  await page.locator('#api-key').fill('unit-test-fake-key');await page.locator('#lookup').click();await page.getByText('공식 프로필 조회 성공',{exact:false}).waitFor();assert.equal(await page.locator('#api-key').inputValue(),'');assert.equal(await page.locator('#q').inputValue(),'');
  const stored=await page.evaluate(()=>JSON.stringify(localStorage));assert(!stored.includes('unit-test-fake-key'));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.reload();await page.locator('#action-results .rank-main').getByText('희귀 투구 연마 다음 단계',{exact:false}).waitFor();assert.equal(await page.locator('#character').inputValue()!=='manual',true);assert.deepEqual(errors,[]);
  await page.screenshot({path:'/tmp/loa-eff-'+width+'.png',fullPage:true});console.log('PASS efficiency '+width+'px: dashboard selection, manual stats/candidate, inventory gating, target, compass/hell nested, API mock/key omitted, reload, no overflow/errors');await page.close();
 }
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
