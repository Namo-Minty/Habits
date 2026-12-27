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
  const type=filename.endsWith('.ics')?'text/calendar':'application/json',file=new File([data],filename,{type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))return navigator.share({files:[file]});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
window.claude={use:async n=>({db,downloads})[n]||null};
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
}
