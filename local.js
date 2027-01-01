/* Saves everything on this device, and keeps the app working offline. */
window.LOCAL=true;
{
const KEY='habits-v1',subs=[];
const load=()=>JSON.parse(localStorage.getItem(KEY)||'{}');
const save=st=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{throw{code:'quota_exceeded'}}fire()};
const merge=(a,b)=>{for(const k in b){const v=b[k];if(v&&typeof v==='object'&&!Array.isArray(v)&&a[k]&&typeof a[k]==='object')merge(a[k],v);else a[k]=v}};
const view=c=>{const st=load();return{docs:Object.keys(st).filter(p=>p.startsWith(c+'/')).map(p=>({id:p.slice(c.length+1),data:()=>st[p]})),metadata:{fromCache:false}}};
const fire=()=>subs.forEach(([c,f])=>f(view(c)));
addEventListener('storage',e=>{if(e.key===KEY)fire()});
const db={collection:c=>({onSnapshot(f){subs.push([c,f]);f(view(c))}}),doc:p=>({
  async get(){return{exists:p in load()}},
  async set(d){const s=load();s[p]=d;save(s)},
  async update(d){const s=load();if(!s[p])throw{code:'invalid_argument'};merge(s[p],d);save(s)},
  async delete(){const s=load();delete s[p];save(s)}})};
const downloads={async save({filename,data}){
  const type=filename.endsWith('.png')?'image/png':'application/json',file=new File([data],filename,{type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))return navigator.share({files:[file]});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
window.claude={use:async n=>({db,downloads})[n]||null};
navigator.storage?.persist?.();
/* The files are kept in one cache, named after their version. The phone may fetch a new version behind a page that is still the old one, so the page notes which cache it came from before that can start */
if(navigator.serviceWorker&&window.caches){
  const kept=async()=>(await caches.keys()).filter(k=>k.startsWith('habits-')),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const reg=kept().catch(()=>[]).then(async k=>{const g=await navigator.serviceWorker.register('sw.js');return{g,ran:k[0]||(await navigator.serviceWorker.ready,await kept())[0]}});reg.catch(()=>{});
  /* 'same', or 'new' once the new version is in and the old one is gone, so a reload is sure to show it */
  window.newest=async()=>{
    const r=await fetch('sw.js?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout?.(15000)}),v=r.ok&&(await r.text()).match(/habits-[0-9a-f]{8}/)?.[0];if(!v)throw 0;
    const {g,ran}=await reg;if(v===ran)return'same';
    await g.update().catch(()=>{});
    for(let i=0;i<120;i++){const k=await kept();if(k.length===1&&k[0]===v&&g.active?.state==='activated')return'new';await wait(250)}
    throw{late:true}};
}else navigator.serviceWorker?.register('sw.js');
}
