const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8771','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;
try{await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const width of [1280,390,320]){
 const page=await browser.newPage({viewport:{width,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8771/planner/efficiency.html');await page.locator('#lookup-name').fill('테스트 캐릭터');
 await page.getByText('공식 API로 캐릭터 조회 (공용 또는 개인 키)').click();await page.route('https://developer-lostark.game.onstove.com/**',async route=>{
 assert.equal(route.request().headers().authorization,'bearer unit-test-aggregate-key');
 assert(!route.request().url().includes('unit-test-aggregate-key'));await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ArmoryProfile:{CharacterName:'테스트 캐릭터',CharacterClassName:'소서리스',ItemAvgLevel:'1710',CombatPower:'1099.95'},ArmoryEngraving:{Effects:[{Name:'원한',Grade:'유물',Level:0,EnhanceLevel:1}]},ArmoryEquipment:[{Type:'투구',Grade:'희귀',EnchantLevel:0,EnhanceLevel:5,Tooltip:JSON.stringify({Element_001:{type:'ItemTitle',value:{leftStr2:'아이템 레벨 1700 (티어 4)'}},Element_004:{type:'ItemPartBox',value:{Element_000:'기본 효과',Element_001:'힘 +100000<BR>민첩 +100000<BR>지능 +100000'}},Element_006:{type:'ItemPartBox',value:{Element_000:'[연마] 0단계',Element_001:'...'}},Element_007:{type:'ItemPartBox',value:{Element_000:'[재련] 5단계',Element_001:'...'}}})}],ArmorySkills:[{Name:'테스트 스킬',DamageGem:{Level:7,Name:'보석'}}],ArkGrid:{Slots:[]}})});});
 await page.locator('#api-key').fill('unit-test-aggregate-key');await page.locator('#lookup').click();await page.locator('#auto-status').getByText('계산 가능 0개',{exact:false}).waitFor();await page.locator('#auto-relative').getByText('각인 상대 성장률 미리보기',{exact:false}).waitFor();assert.equal(await page.locator('#auto-map-engr').isChecked(),true);
 await page.locator('#auto-orb').fill('0');await page.locator('#auto-orb').blur();await page.locator('#auto-map-engr').check();
 await page.locator('#auto-status').getByText('계산 가능 1개',{exact:false}).waitFor();await page.locator('#action-results').getByText('원한 슬롯 1→2',{exact:false}).waitFor();
 await page.locator('#action-results [data-lock]').click();await page.locator('#action-results').getByText('경로 제외',{exact:false}).waitFor();
 assert.equal(await page.locator('#auto-map-gear').count(),0);await page.locator('#auto-list-disclosure summary').click();await page.locator('#auto-list').getByText('투구 연마 0→1',{exact:true}).waitFor();await page.locator('#auto-list article').filter({hasText:'투구 연마'}).getByRole('button').click();
 assert.equal(await page.locator('#auto-form [name=tier]').inputValue(),'4');await page.locator('#auto-form [name=oldEffect]').fill('1');await page.locator('#auto-form [name=newEffect]').fill('1.00117');await page.locator('#auto-form [name=effectVerified]').check();await page.locator('#auto-form button').click();
 await page.locator('#auto-status').getByText('계산 가능 2개',{exact:false}).waitFor();await page.locator('#action-results').getByText('투구 연마 0→1',{exact:false}).waitFor();
 assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('unit-test-aggregate-key')));assert.equal(await page.locator('#api-key').inputValue(),'');
 assert.equal(await page.locator('a[href^="http"]').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
 await page.locator('#profile-edit summary').click();await page.locator('#p').fill('1100');await page.locator('#p').blur();await page.locator('#auto-status').getByText('프로필 변경됨',{exact:false}).waitFor();
 assert.equal(await page.locator('#action-results').getByText('원한 슬롯 1→2').count(),0);
 await page.close();console.log('PASS growth auto UI '+width+'px: aggregate discovery, mapping gate, exact cost, AP effect, lock, stale snapshot, key privacy, no external link/overflow/errors');
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
