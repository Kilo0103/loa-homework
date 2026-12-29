const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
(async()=>{const server=spawn('python',['-m','http.server','8779','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;try{
await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
for(const width of [1440,1024,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:860},hasTouch:width<700,isMobile:width<700});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:8779/planner/',read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('loa-planner-v2'))),overflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.goto(url);await page.locator('#add:enabled').waitFor();
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('loa-planner-v2'));const make=(id,name,server,done,q)=>({id,name,job:'소서리스',server,level:1740,power:4400,rewardPower:q,story:true,gold:true,daily:[{id:'d'+id,name:'의뢰',kind:'custom',target:5,done,direct:done,active:true}],weekly:[]});s.characters=[make('a0','A 첫째','아브렐슈드',5,1200),make('b0','B첫째','카마인',0,9600),make('a1','A 둘째','아브렐슈드',0,2200),make('b1','B 둘째','카마인',0,10000)];s.assets['실링']=777;localStorage.setItem('loa-planner-v2',JSON.stringify(s))});
 await page.reload();await page.locator('#add:enabled').waitFor();
 const a=page.locator('[data-server-group="아브렐슈드"]'),b=page.locator('[data-server-group="카마인"]'),bt=b.locator('.server-toggle');
 assert.equal(await a.locator('.roster-card').count(),2);assert.equal(await b.locator('.roster-card').count(),2);
 assert.equal(await a.locator('.server-heading small').innerText(),'2명 · 직접 5/5 · 골드 2/6');
 assert.equal(await b.locator('.server-heading small').innerText(),'2명 · 직접 0/5 · 골드 2/6');await overflow();
 await page.locator('[data-cid=b0] .roster-select').click();await page.getByRole('button',{name:'즉시 +1'}).click();assert.equal((await read()).characters.find(c=>c.id==='b0').daily[0].done,0);
 if(width>680){await bt.click();assert.equal(await page.locator('#detail-panel').isVisible(),false)}
 else{await page.locator('#back-detail').click();await bt.click()}
 assert.equal(await bt.getAttribute('aria-pressed'),'false');assert.equal(await b.locator('.roster-card').count(),0);assert.equal(await a.locator('.roster-card').count(),2);assert.equal((await read()).characters.length,4);
 await page.reload();assert.equal(await bt.getAttribute('aria-pressed'),'false');await overflow();
 await page.locator('[data-cid=a1] .roster-select').click();await page.getByRole('button',{name:'즉시 +1'}).click();assert.equal((await read()).characters.find(c=>c.id==='a1').daily[0].done,1);await page.locator('#back-detail').click();
 await a.locator('[data-cid=a1] [data-action=up]').click();assert.deepEqual((await read()).characters.map(c=>c.id),['a1','b0','a0','b1']);
 await page.getByRole('button',{name:'설정 · 자산'}).click();await page.locator('#settings-server').selectOption(JSON.stringify('아브렐슈드'));await page.locator('[data-asset=실링]').fill('111');await page.locator('[data-asset=실링]').blur();
 await page.locator('#settings-server').selectOption(JSON.stringify('카마인'));assert.equal(await page.locator('[data-asset=실링]').inputValue(),'0');await page.locator('[data-asset=실링]').fill('222');await page.locator('[data-asset=실링]').blur();
 assert.equal((await read()).assets['실링'],777);await page.locator('#close').click();
 await page.getByRole('link',{name:'성장 효율',exact:true}).click();assert.equal(await page.locator('#character option[value=b0]').count(),0);await page.locator('#character').selectOption('a0');await page.locator('#manual-start').click();await page.getByText('고급 설정 · 수동 재료 및 수급').click();await page.locator('#import-assets').click();assert.equal(await page.locator('#holdings [data-material=실링]').inputValue(),'111');await overflow();
 await page.getByRole('button',{name:'황금 나침반',exact:true}).click();assert((await page.locator('#compass-info').innerText()).includes('2,200 Q'));assert(!(await page.locator('#compass-info').innerText()).includes('10,000 Q'));
 const profile={CharacterName:'B첫째',CharacterClassName:'소서리스',ServerName:'카마인',ItemAvgLevel:'1740',CombatPower:'4400'};
 await page.route('https://loa-homework-central-lookup.kyjkyj0816.workers.dev/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ArmoryProfile:profile,ArmoryEquipment:[],ArmorySkills:[],ArmoryEngraving:{Effects:[]},ArkGrid:{Slots:[]}})}));
 await page.locator('#lookup-name').fill('B첫째');await page.locator('#lookup').click();await page.getByText('공식 프로필 조회 성공',{exact:false}).waitFor().catch(async e=>{console.error(await page.locator('#lookup-status').textContent());throw e});assert.equal(await page.locator('#character').inputValue(),'manual');assert((await page.locator('#profile-meta').innerText()).includes('꺼진 서버'));assert.equal(await page.locator('#holdings [data-material=실링]').inputValue(),'0');

 await page.getByRole('link',{name:'숙제 현황',exact:true}).first().click();await bt.click();assert.equal(await bt.getAttribute('aria-pressed'),'true');assert.equal(await b.locator('.roster-card').count(),2);await overflow();
 await page.getByRole('link',{name:'동료 효율표',exact:true}).first().click();await page.locator('#cp-server').selectOption(JSON.stringify('아브렐슈드'));await page.locator('#companion-stock [name=growth]').fill('55');await page.locator('#companion-stock button').click();await page.locator('#cp-server').selectOption(JSON.stringify('카마인'));assert.equal(await page.locator('#companion-stock [name=growth]').inputValue(),'0');await page.locator('#cp-server').selectOption(JSON.stringify('아브렐슈드'));assert.equal(await page.locator('#companion-stock [name=growth]').inputValue(),'55');await overflow();
 await page.getByRole('link',{name:'내실 관리',exact:true}).click();await page.locator('#inner-server').selectOption(JSON.stringify('아브렐슈드'));assert.equal(await page.locator('#inner-character option[value=b0]').count(),0);await page.locator('#inner-server').selectOption(JSON.stringify('카마인'));assert.equal(await page.locator('#inner-character option[value=a0]').count(),0);await overflow();
 await page.getByRole('link',{name:'숙제 현황',exact:true}).first().click();await a.locator('.server-toggle').click();await bt.click();assert.equal(await page.locator('.roster-card').count(),0);
 await page.getByRole('link',{name:'동료 효율표',exact:true}).first().click();await page.locator('#cp-server-note').getByText('모든 서버 원정대가 꺼져 있습니다.',{exact:false}).waitFor();await page.locator('#cp-selection').waitFor({state:'hidden'});await page.getByRole('link',{name:'숙제 현황',exact:true}).first().click();await a.locator('.server-toggle').click();await bt.click();
 // Import regression: active/disabled server selection, exact same-job rows do not block, genuine ambiguity explained.
 await bt.click();
 const list=[{CharacterName:'A 첫째',ServerName:'아브렐슈드'},{CharacterName:'A 둘째',ServerName:'아브렐슈드'},{CharacterName:'A신규',ServerName:'아브렐슈드'},{CharacterName:'B첫째',ServerName:'카마인'},{CharacterName:'B신규',ServerName:'카마인'}].map(c=>({...c,CharacterClassName:'소서리스',ItemAvgLevel:'1740'}));
 await page.route('https://loa-homework-central-lookup.kyjkyj0816.workers.dev/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(list)}));
 async function lookup(){await page.getByRole('button',{name:'원정대 불러오기',exact:true}).first().click();await page.locator('#roster-name').fill('B첫째');await page.getByRole('button',{name:'원정대 조회',exact:true}).click();await page.getByRole('heading',{name:'조회된 원정대 5명'}).waitFor()}
 await lookup();const lookupB=page.locator('.lookup-server').filter({has:page.locator('[data-roster-server="카마인"]')});
 assert.equal(await page.getByRole('combobox',{name:'A신규 등록 방법'}).inputValue(),'new');await lookupB.getByRole('button',{name:'서버 선택 해제'}).click();
 if(width===1440){await page.getByRole('button',{name:'선택 전투력 확인'}).click();await page.getByRole('button',{name:'전투력 조회 중단 후 가져오기'}).click()}else await page.getByRole('button',{name:'선택 내용을 가져오기'}).click();await page.getByRole('heading',{name:'A신규',exact:true}).waitFor();assert.equal(await b.locator('.roster-card').count(),0);assert.equal((await read()).characters.length,5);
 await lookup();const lookupA=page.locator('.lookup-server').filter({has:page.locator('[data-roster-server="아브렐슈드"]')});await lookupA.getByRole('button',{name:'서버 선택 해제'}).click();assert.equal(await page.getByRole('combobox',{name:'B신규 등록 방법'}).inputValue(),'');
 await page.getByRole('button',{name:'선택 내용을 가져오기'}).click();assert((await page.locator('#roster-action-status').innerText()).includes('등록 방법을 먼저 선택'));assert.equal(await page.getByRole('combobox',{name:'B신규 등록 방법'}).getAttribute('aria-invalid'),'true');
 // B첫째 is a known fixture; B신규 is explicitly new, both in disabled server and hidden after import.
 await page.getByRole('combobox',{name:'B신규 등록 방법'}).selectOption('new');await page.getByRole('button',{name:'선택 내용을 가져오기'}).click();await page.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await bt.getAttribute('aria-pressed'),'false');assert.equal(await b.locator('.roster-card').count(),0);assert((await read()).characters.some(c=>c.name==='B신규'));await bt.click();assert(await page.getByRole('heading',{name:'B신규',exact:true}).isVisible());
 await page.screenshot({path:'/tmp/loa-servers-'+width+'.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS '+width+'px: server groups, independent direct counts, hide/reload/re-enable, order/asset separation, Q and companion/inner scope, no overflow or script errors');await page.close()
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
