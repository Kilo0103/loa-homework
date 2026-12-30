const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const base='http://127.0.0.1:8789';
async function layout(page,label){
 const v=await page.evaluate(()=>{
  const all=[...document.querySelectorAll('button,input:not([type=hidden]):not([type=file]),select,summary,a[href]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>3&&e.getBoundingClientRect().height>3);
  const bounds=all.map(e=>({e,r:e.getBoundingClientRect(),name:e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,40)})),overlap=[];
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const a=bounds[i],b=bounds[j];if(!a.e.contains(b.e)&&!b.e.contains(a.e)&&Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>3&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>3)overlap.push(a.name+'/'+b.name)}
  return {width:innerWidth,scroll:document.documentElement.scrollWidth,overlap,clipped:bounds.filter(x=>x.r.left<-2||x.r.right>innerWidth+2).map(x=>x.name)};
 });
 assert.ok(v.scroll<=v.width+1,label+' overflow '+JSON.stringify(v));assert.deepEqual(v.overlap,[],label+' overlap');assert.deepEqual(v.clipped,[],label+' clipped');
}
(async()=>{
 const server=spawn('python',['-m','http.server','8789','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});let browser;
 try{
  await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  for(const width of [320,390,768,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900},colorScheme:width===390||width===1440?'dark':'light'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const mock={ArmoryProfile:{CharacterName:'표검수',CharacterClassName:'인파이터',ItemAvgLevel:'1710',CombatPower:'1000',ServerName:'카마인'},ArmoryEngraving:{Effects:[{Name:'원한',Grade:'유물',Level:0,EnhanceLevel:1}]},ArmoryEquipment:[],ArmorySkills:[],ArkGrid:{Slots:[]}};
   await page.route('https://loa-homework-central-lookup.kyjkyj0816.workers.dev/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':base},body:JSON.stringify(mock)}));
   await page.goto(base+'/planner/efficiency.html');
   assert.equal(await page.locator('#eff-workspace').isVisible(),false);
   assert.equal(await page.locator('#landing-search-slot #lookup-form').count(),1);
   await page.locator('#lookup-name').fill('표검수');await page.locator('#lookup-name').press('Enter');
   await page.locator('#lookup-status').getByText('공식 프로필 조회 성공 (공용)',{exact:false}).waitFor({timeout:5000}).catch(async e=>{throw new Error('lookup status: '+await page.locator('#lookup-status').textContent()+'; errors: '+errors.join('; '),{cause:e})});
   assert.equal(await page.locator('#header-search-slot #lookup-form').count(),1);
   assert.equal(await page.getByRole('heading',{name:'성장 효율표',exact:true}).count(),1);
   await page.locator('#auto-condition-disclosure > summary').click();await page.locator('#auto-orb').fill('0');await page.locator('#auto-orb').blur();
   await page.locator('#manual-candidate summary').click();const form=page.locator('#candidate');
   async function add(name,delta,g,group,material='',amount=0){
    await form.locator('[name=kind]').selectOption('manual');await form.locator('[name=name]').fill(name);await form.locator('[name=deltaP]').fill(String(delta));
    await form.locator('[name=direct]').fill(String(g));await form.locator('[name=eligible]').selectOption('trade');await form.locator('[name=group]').fill(group);
    if(group)await form.locator('[name=combine]').check();if(material){await form.locator('[name=material]').selectOption(material);await form.locator('[name=amount]').fill(String(amount))}
    await form.locator('[name=costConfirmed]').check();await form.locator('#add-action').click()
   }
   await add('투구 재련 10→11',100,1000,'fixture-a');await add('장신구 연마 2→3',50,2000,'fixture-b');
   await page.locator('#material-prices summary').click();await page.locator('[data-unit-price="생명의 수호석"]').fill('2.5');await page.locator('[data-unit-price="생명의 수호석"]').blur();
   await add('일반 추가 후보',20,0,'','생명의 수호석',10);
   const ranked=page.locator('.eff-rank-table .rank-main');
   await ranked.filter({hasText:'투구 재련 10→11'}).waitFor();assert.equal(await ranked.filter({hasText:'장신구 연마 2→3'}).count(),1);
   await ranked.filter({hasText:'일반 추가 후보'}).getByText('25 G',{exact:true}).waitFor();
   assert.equal(await page.locator('#profile-projected').textContent(),'1,155');assert.equal(await page.locator('.route-steps li').count(),2);
   await page.locator('.route-step summary').first().click();await page.locator('.route-step[open] .route-step-info').getByText('누적',{exact:false}).waitFor();
   await page.locator('[data-rank-filter=honing]').click();assert.equal(await ranked.count(),1);assert.equal(await page.locator('#profile-projected').textContent(),'1,155');
   await page.locator('[data-rank-filter=all]').click();
   const first=ranked.filter({hasText:'투구 재련 10→11'});await first.locator('[data-row-toggle]').click();assert.equal(await first.locator('[data-row-toggle]').getAttribute('aria-expanded'),'true');
   assert.equal(await page.locator('dialog[open]').count(),0);
   await page.locator('#trade').fill('1100');await page.locator('#trade').blur();assert.equal(await page.locator('#profile-projected').textContent(),'1,100');
   await ranked.filter({hasText:'장신구 연마 2→3'}).getByText('유통 골드 예산 부족',{exact:false}).waitFor();
   await layout(page,'expanded '+width);
   await page.locator('#trade').fill('');await page.locator('#trade').blur();
   await page.locator('#material-prices summary').click();await page.locator('#manual-candidate summary').click();await page.locator('#auto-condition-disclosure > summary').click();
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:'/tmp/loa-ranked-'+width+'.png'});
   await layout(page,'compact '+width);
   await page.reload();assert.equal(await page.locator('[data-unit-price="생명의 수호석"]').inputValue(),'2.5');assert.equal(await page.locator('#profile-projected').textContent(),'1,155');
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS ranked table '+width+'px: header search, auto/manual unified, verified costs, scoped prices, cumulative route, filters, row expansion, constrained route, no overlaps');
  }
 }finally{await browser?.close();server.kill()}
})().catch(err=>{console.error(err);process.exitCode=1});
