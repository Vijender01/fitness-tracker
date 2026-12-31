// Client cache REMOVED: stale in-memory shapes contributed to navigation
// crashes. Always fetch fresh; skeletons cover the wait.
export function cachedJson(url,{onData}={}){
  return fetch(url,{cache:'no-store'}).then(r=>r.json()).then(j=>{if(onData)onData(j,false);return j;});
}
export function invalidate(){}
