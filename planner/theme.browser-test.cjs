const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
(async()=>{
  const server=spawn('python',['-m','http.server','8777','--bind','127.0.0.1'],{cwd:process.cwd(),stdio:'ignore'});
  let browser;
  try{
    await new Promise(r=>setTimeout(r,500));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
    const pages=['','efficiency.html','companion.html','inner.html'];
    const base='http://127.0.0.1:8777/planner/';
    const key='loa.planner.theme.v1';
    for(const width of [1440,768,390,320]){
      const ctx=await browser.newContext({viewport:{width,height:860},colorScheme:'dark',isMobile:width<700,hasTouch:width<700});
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const theme=()=>page.locator('html').getAttribute('data-theme');
      const choose=v=>page.getByRole('combobox',{name:'화면 테마'}).selectOption(v);
      const checkHeader=async()=>{
        const limits=await page.evaluate(()=>{
          const els=[...document.querySelectorAll('.header .brand,.header .header-actions button,.header .header-link,.header .theme-control select')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
          let overlaps=0;
          for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
            const a=els[i],b=els[j];
            if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2) overlaps++;
          }
          return {overlaps,inside:els.every(r=>r.left>=-1&&r.right<=innerWidth+1)};
        });
        assert.equal(limits.overlaps,0);
        assert.equal(limits.inside,true);
      };
      await page.goto(base);
      assert.equal(await theme(),'dark');
      assert.equal(await page.getByRole('combobox',{name:'화면 테마'}).inputValue(),'system');
      assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 24, 32)');
      // manual preference persists through navigation and same-origin tabs.
      await choose('light'); assert.equal(await theme(),'light');
      const other=await ctx.newPage(); await other.goto(base+'inner.html');
      assert.equal(await other.locator('html').getAttribute('data-theme'),'light');
      await choose('dark');
      await other.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
      await other.close();
      for(const path of pages){
        await page.goto(base+path); await checkHeader();
        assert.equal(await theme(),'dark');
        assert.equal(await page.getByRole('combobox',{name:'화면 테마'}).count(),1);
        assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 24, 32)');
        const card=page.locator('.card,.group,.metric').filter({visible:true}).first();
        if(await card.count()) {
          const colors=await card.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);
          assert.equal(colors[0],'rgb(229, 235, 241)');
          assert.notEqual(colors[1],'rgb(255, 255, 255)');
        }
        const darkWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
        await choose('light'); await checkHeader();
        assert.equal(await theme(),'light');
        assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(244, 246, 248)');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),darkWidth,'theme change should not alter layout width');
        await choose('dark');
      }
      await choose('system');
      await page.emulateMedia({colorScheme:'light'}); await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
      await page.emulateMedia({colorScheme:'dark'}); await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'system');
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log('PASS theme '+width+'px: four tabs, native controls, no header overlap, storage sync, dark colors and system media');
    }
  } finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
