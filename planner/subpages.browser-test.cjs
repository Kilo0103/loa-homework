const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const base='http://127.0.0.1:8787';
const screenshots=process.env.LOA_UI_SCREENSHOTS||'/tmp';
const name='화면가독성테스트캐릭터이름';
const char={CharacterName:name,CharacterClassName:'인파이터',ItemAvgLevel:'1710.00',CombatPower:'1099.95',ServerName:'테스트'};
const profile={ArmoryProfile:char,ArmoryEquipment:[],ArmorySkills:[],ArmoryEngraving:{Effects:[{Name:'원한',Grade:'유물',Level:0,EnhanceLevel:1}]},ArkGrid:{Slots:[]}};
async function assertLayout(page,where){
 const result=await page.evaluate(()=>{
  const controls=[...document.querySelectorAll('button,input:not([type=hidden]):not([type=file]),select,summary,a[href]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>3&&e.getBoundingClientRect().height>3);
  const bounds=controls.map(e=>({e,r:e.getBoundingClientRect(),name:(e.id||e.getAttribute('name')||e.textContent).trim().slice(0,40)}));
  const clipped=bounds.filter(({r})=>r.x<-2||r.right>innerWidth+2).map(({name})=>name);
  const collisions=[];
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
   const a=bounds[i],b=bounds[j];
   if(a.e.contains(b.e)||b.e.contains(a.e))continue;
   if(Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>3&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>3)collisions.push(a.name+' / '+b.name)
  }
  return {scrollWidth:document.documentElement.scrollWidth,width:innerWidth,clipped,collisions};
 });
 assert.ok(result.scrollWidth<=result.width+1,where+': page overflow '+JSON.stringify(result));
 assert.deepEqual(result.clipped,[],where+': clipped controls');
 assert.deepEqual(result.collisions,[],where+': overlapping controls');
}
async function image(page,name){await page.screenshot({path:path.join(screenshots,'loa-ui-'+name+'.png')})}
(async()=>{
 fs.mkdirSync(screenshots,{recursive:true});
 const server=spawn('python',['-m','http.server','8787','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});
 let browser;
 try{
  await new Promise(r=>setTimeout(r,500));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  for(const width of [320,390,768,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   let status=429,requested=0;
   await page.route('https://loa-homework-central-lookup.kyjkyj0816.workers.dev/**',route=>{
    requested++;
    assert.equal(route.request().headers().authorization,undefined);
    return route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':base,'retry-after':'10','access-control-expose-headers':'Retry-After'},body:JSON.stringify(status===200?profile:{error:'shared_rate_limit'})});
   });
   await page.addInitScript(()=>{
    if(!localStorage.getItem('loa-planner-v2'))localStorage.setItem('loa-planner-v2',JSON.stringify({version:2,characters:Array.from({length:6},(_,i)=>({id:'fixture-'+i,name:'매우긴캐릭터명가독성테스트'+i,job:'소울이터',server:'테스트',level:1710+i,power:1099.95+i,rewardPower:1100,story:true,gold:i<6,daily:[],weekly:[]})),assets:{},prefs:{}}));
   });
   await page.goto(base+'/planner/efficiency.html');
   assert.equal(await page.locator('#eff-workspace').isVisible(),false);
   await assertLayout(page,'landing '+width);
   assert.equal(await page.locator('#lookup-name').isVisible(),true);
   await image(page,'landing-'+width);
   await page.locator('#lookup-name').fill(name);
   await page.locator('#lookup-name').press('Enter');
   await page.locator('#lookup-status').getByText('공용 조회 요청 한도',{exact:false}).waitFor();
   assert.equal(await page.locator('#eff-workspace').isVisible(),false);
   status=200;
   await page.locator('#lookup-name').press('Enter');
   await page.locator('#lookup-status').getByText('공식 프로필 조회 성공 (공용)',{exact:false}).waitFor();
   assert.equal(requested,2);
   assert.equal(await page.locator('#eff-workspace').isVisible(),true);
   assert.equal(await page.locator('#profile-title').textContent(),name);
   assert.equal(await page.locator('#profile-p').textContent(),'1,099.95');
   assert.equal(await page.locator('#manual-candidate').getAttribute('open'),null);
   assert.equal(await page.locator('#auto-list-disclosure').getAttribute('open'),null);
   await image(page,'results-'+width);
   await assertLayout(page,'results '+width);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('loa-efficiency-v1')).records.manual.base.name);
   status=429;
   await page.locator('#lookup-name').fill('다른캐릭터검색오류');
   await page.locator('#lookup-name').press('Enter');
   await page.locator('#lookup-status').getByText('공용 조회 요청 한도',{exact:false}).waitFor();
   assert.equal(await page.locator('#profile-title').textContent(),name);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('loa-efficiency-v1')).records.manual.base.name),saved);
   for(const tab of ['daily','weekly','compass','hell','naraka','growth']){
    await page.locator('[data-tab="'+tab+'"]').click();
    assert.equal(await page.locator('[data-panel]:visible').count(),1);
    await assertLayout(page,tab+' '+width)
   }
   await page.locator('#profile-edit summary').click();await page.locator('#q').fill('1100');await page.locator('#q').blur();
   await page.locator('#manual-candidate summary').click();await page.locator('[name=kind]').selectOption('manual');await page.locator('#candidate [name=name]').fill('검수용 수동 후보');await page.locator('[name=deltaP]').fill('10');await page.locator('[name=costConfirmed]').check();await page.locator('#add-action').click();
   await page.locator('#action-results .rank-main').getByText('검수용 수동 후보',{exact:true}).waitFor();
   await assertLayout(page,'manual expanded '+width);
   await page.reload();assert.equal(await page.locator('#eff-workspace').isVisible(),true);assert.equal(await page.locator('#profile-title').textContent(),name);await page.locator('#action-results .rank-main').getByText('검수용 수동 후보',{exact:true}).waitFor();
   await page.getByRole('link',{name:'동료 효율표',exact:true}).click();
   assert.equal(await page.locator('#cp-combat-catalog').getAttribute('open'),null);
   assert.equal(await page.locator('#cp-char-details').getAttribute('open'),null);
   await assertLayout(page,'companion '+width);
   await page.locator('#cp-combat-catalog summary').click();
   await page.locator('[name=owned][value=아델]').check();
   await page.locator('[name=offers][value=에아달린]').check();
   await page.locator('#cp-selection-form button.primary').click();
   assert.equal(await page.locator('#cp-combat-catalog').getAttribute('open'),'');
   await image(page,'companion-'+width);
   await assertLayout(page,'companion expanded '+width);
   await page.getByRole('link',{name:'내실 관리',exact:true}).click();
   await page.getByRole('heading',{name:'내실 관리',exact:true}).waitFor();
   assert.equal(await page.locator('#backup-panel').isVisible(),false);
   await page.locator('#backup').click();
   assert.equal(await page.locator('#backup-panel').isVisible(),true);
   assert.equal(await page.locator('dialog[open]').count(),0);
   assert.equal(await page.locator('#backup').getAttribute('aria-expanded'),'true');
   await assertLayout(page,'inner backup '+width);
   await page.locator('#close-backup').click();
   await page.locator('#search').fill('생명의 숨결');
   await page.locator('#inner-breath summary').click();
   await page.locator('#inner-breath [data-kind=task]').first().check();
   await image(page,'inner-'+width);
   await assertLayout(page,'inner detail '+width);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS '+width+'px, search landing, Enter/429/success, old profile preserved, all reward views, expanded manual, companion and inline inner backup, no visible overlap or page overflow');
  }
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
