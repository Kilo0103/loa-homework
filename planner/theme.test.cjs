const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'theme.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'theme.css'), 'utf8');
const key = 'loa.planner.theme.v1';
class Element {
  constructor(name) { this.name = name; this.children = []; this.events = {}; this.attrs = {}; this.value = ''; }
  appendChild(el) { this.children.push(el); }
  setAttribute(k,v) { this.attrs[k] = v; }
  addEventListener(k,fn) { this.events[k] = fn; }
}
function boot({stored,systemDark=false,denied=false,hasMedia=true,readyState='loading',data={}}={}) {
  let count = 0;
  const root = {dataset:{}}, header = new Element('header'), storage = {...data};
  if (stored !== undefined) storage[key] = stored;
  const docEvents = {}, winEvents = {}, media = {matches:systemDark, addEventListener(k, fn) { this.change=fn; }};
  const doc = {
    documentElement:root, readyState, addEventListener(k,fn){docEvents[k]=fn;},
    createElement(name){ count++; return new Element(name); },
    getElementById(){return null;}, querySelector(){return header;}
  };
  const win = {addEventListener(k,fn){winEvents[k]=fn;}};
  if(hasMedia) win.matchMedia=()=>media;
  vm.runInNewContext(source,{document:doc,window:win,localStorage:{
    getItem(k){if(denied) throw Error('denied'); return storage[k] ?? null;},
    setItem(k,v){if(denied) throw Error('denied'); storage[k]=v;}
  }});
  return {
    root,storage,header,media,winEvents,
    mount(){docEvents.DOMContentLoaded?.();}, get count(){return count;},
    get select(){return header.children[0]?.children[1];},
    choose(v){this.select.value=v; this.select.events.change();},
    system(v){media.matches=v; media.change?.();}
  };
}
let a=boot({systemDark:true,data:{'roster':'unchanged'}});
assert.equal(a.root.dataset.theme,'dark','early paint follows OS');
assert.equal(a.count,0,'DOM control mounted after head');
a.mount();
assert.equal(a.select.value,'system');
assert.deepEqual(a.select.children.map(e=>e.value),['system','light','dark']);
assert.equal(a.select.attrs['aria-label'],'화면 테마');
a.choose('light');
assert.equal(a.root.dataset.theme,'light');
assert.equal(a.storage[key],'light');
assert.equal(a.storage.roster,'unchanged');
a.system(false); a.system(true);
assert.equal(a.root.dataset.theme,'light','manual overrides OS');
a.choose('system'); a.system(false);
assert.equal(a.root.dataset.theme,'light');
a.system(true);
assert.equal(a.root.dataset.theme,'dark');
a.storage[key]='light'; a.winEvents.storage({key});
assert.equal(a.root.dataset.theme,'light');
assert.equal(a.select.value,'light');
a.storage[key]='dark'; a.winEvents.storage({key:'unrelated'});
assert.equal(a.root.dataset.theme,'light','unrelated storage unchanged');
a.winEvents.storage({key});
assert.equal(a.root.dataset.theme,'dark');
delete a.storage[key]; a.winEvents.storage({key:null});
assert.equal(a.root.dataset.themePreference,'system');
let b=boot({stored:'dark',systemDark:false,readyState:'complete'});
assert.equal(b.root.dataset.theme,'dark'); assert.equal(b.select.value,'dark');
let c=boot({stored:'bogus',hasMedia:false});
assert.equal(c.root.dataset.theme,'light'); assert.equal(c.root.dataset.themePreference,'system');
let d=boot({denied:true,readyState:'complete'});
d.choose('dark');
assert.equal(d.root.dataset.theme,'dark','storage-denied page still works');
for(const page of ['index','efficiency','companion','inner']){
  const html=fs.readFileSync(path.join(__dirname,page+'.html'),'utf8');
  const script=html.indexOf('<script src="./theme.js"></script>');
  const base=html.indexOf('<link rel="stylesheet" href="./style.css">');
  const theme=html.indexOf('<link rel="stylesheet" href="./theme.css">');
  assert(script>0&&script<base&&base<theme&&theme<html.indexOf('</head>'),page+' head order');
  assert.equal((html.match(/theme\.js/g)||[]).length,1);
  assert.equal((html.match(/theme\.css/g)||[]).length,1);
}
function luminance(hex) {
 return hex.match(/\w\w/g).map((x,i)=>{const s=parseInt(x,16)/255; return (s<=0.04045?s/12.92:((s+.055)/1.055)**2.4)*[.2126,.7152,.0722][i]}).reduce((a,b)=>a+b,0);
}
function ratio(a,b) {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const pairs=[['e5ebf1','101820'],['e5ebf1','17212b'],['aebdca','17212b'],['aebdca','202d39'],['7ee2c6','193c39'],['082621','7ee2c6'],['f5d185','49371f'],['ffba93','442b21'],['8cc7f5','20354c'],['ffb9b3','492d32'],['d6dde5','333b45'],['f0f4f7','1d2b36'],['f5d185','352a1d']];
for(const [fg,bg] of pairs) assert(ratio(fg,bg)>=4.5, fg+'/' + bg+' ratio '+ratio(fg,bg));
assert(css.includes('color-scheme: dark'));
console.log('theme behavior, 4 page integration, 13 contrast pairs passed');
