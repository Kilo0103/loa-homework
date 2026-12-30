const {chromium}=require('playwright');const assert=require('node:assert/strict');const{spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8772','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;try{
 await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 for(const width of [1280,390,320]){
  const page=await browser.newPage({viewport:{width,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8772/planner/efficiency.html');
  async function fill(id,val){await page.locator('#'+id).fill(String(val));await page.locator('#'+id).blur();}
  await page.locator('#manual-start').click();await fill('name','테스트');await fill('p',1099.95);await fill('q',1099);await fill('bound',12000);
  await page.locator('#target-mode').selectOption('p');await fill('target',1100);
  await page.locator('#manual-candidate summary').click();await page.getByRole('button',{name:'희귀 투구 비용 입력',exact:true}).click();await page.locator('[name=deltaP]').fill('1.29');await page.locator('[name=costConfirmed]').check();await page.locator('#add-action').click();
  await page.locator('#material-prices summary').click();await page.locator('[data-material="실링"]').fill('1500');await page.locator('[data-material="실링"]').blur();
  const before=await page.evaluate(()=>localStorage.getItem('loa-efficiency-v1'));
  await page.getByRole('button',{name:'황금 나침반',exact:true}).click();assert.equal(await page.locator('[data-panel]:visible').count(),1);await fill('cm-date','2026-12-30');await fill('cm-last-q',1100);await fill('cm-grade',1);await page.locator('#cm-record-check').getByText('실제 보상 단계 입력과 다름',{exact:false}).waitFor();assert.equal(await page.locator('#cm-grade').inputValue(),'1');assert.equal(await page.locator('#cm-current-cuts').getByText('현재 평균 미확인',{exact:false}).count(),2);await fill('cm-xp',200);await fill('cm-gear',1700);await fill('cm-acc',1725);
  await page.locator('#cm-type').selectOption('head');await page.locator('#cm-gear-verified').check();await page.locator('#cm-add').click();
  await page.locator('#cm-type').selectOption('boundGold');await page.locator('#cm-gear-verified').uncheck();await page.locator('#cm-add').click();
  assert.equal(await page.locator('#cm-offers article').count(),2);
  await page.locator('#cm-compare').click();await page.locator('#cm-result').getByText('1,101.24 P',{exact:false}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('loa-efficiency-v1')),before,'preview must not change growth inventory');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#cm-scope').selectOption('roster');assert.equal(await page.locator('#cm-gear-fields').isVisible(),false);await fill('cm-date','2026-12-30');await fill('cm-grade',9);await fill('cm-last-q',16100);await fill('cm-xp',200);
  await page.locator('#cm-type').selectOption('gem');await page.locator('#cm-tier').selectOption('special');await page.locator('#cm-binding').selectOption('tradeable');await page.locator('#cm-add').click();
  await page.locator('#cm-type').selectOption('silver');await page.locator('#cm-tier').selectOption('normal');await page.locator('#cm-add').click();
  await page.locator('#cm-compare').click();await page.locator('#cm-result').getByText('126개',{exact:false}).first().waitFor();
  await page.locator('#cm-scope').selectOption('character');assert.equal(await page.locator('#cm-offers article').count(),2);assert.equal(await page.locator('#cm-last-q').inputValue(),'1100');
  await page.reload();await page.getByRole('button',{name:'황금 나침반',exact:true}).click();assert.equal(await page.locator('#cm-offers article').count(),2);
  await page.getByRole('button',{name:'일일',exact:true}).click();assert.equal(await page.locator('[data-panel]:visible').count(),1);await fill('dl-grade',1);await fill('dl-count',7);await fill('dl-dispatch',35);await fill('dl-cost',300);await fill('dl-tickets',0);await page.locator('#dl-calculate').click();await page.locator('#dl-result').getByText('10,500 G',{exact:false}).first().waitFor();
  await page.getByRole('button',{name:'주간 · 더보기',exact:true}).click();await fill('wk-frontier',15);await page.locator('#wk-gem-calc').click();await page.locator('#wk-gems').getByText('208개',{exact:false}).first().waitFor();
  await page.getByRole('button',{name:'지옥',exact:true}).click();await fill('hell-bound',1500);await page.locator('#hell-free').check();await page.locator('#hell-compare').click();await page.locator('#hell-result').getByText('1,500 G',{exact:false}).first().waitFor();
  await fill('hell-cost',300);await page.locator('#hell-compare').click();await page.locator('#hell-result').getByText('유료 보상은',{exact:false}).waitFor();
  await page.getByRole('button',{name:'나락',exact:true}).click();await fill('naraka-bound',1000);await page.locator('#naraka-free').check();await page.locator('#naraka-compare').click();await page.locator('#naraka-result').getByText('1,000 G',{exact:false}).first().waitFor();
  await page.getByRole('button',{name:'황금 나침반',exact:true}).click();await page.locator('#cm-compare').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);await page.screenshot({path:'/tmp/loa-reward-'+width+'.png',fullPage:true});await page.close();
  console.log('PASS rewards '+width+'px: actual options, growth route, no mutation, roster/character separation, reload, daily reserve, hell/naraka, no overflow or JS errors');
 }
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
