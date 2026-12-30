// In-memory stale-while-revalidate cache for GET APIs during a session.
// Shows last data instantly on navigation, then refreshes in background.
// Never persisted, cleared on logout/reload; mutations call invalidate().
const cache=new Map();
export function cachedJson(url,{ttl=20000,onData}={}){
  const hit=cache.get(url);
  if(hit&&onData)onData(hit.data,true);
  if(hit&&Date.now()-hit.at<ttl)return Promise.resolve(hit.data);
  return fetch(url).then(r=>r.json()).then(j=>{cache.set(url,{data:j,at:Date.now()});if(onData)onData(j,false);return j;});
}
export function invalidate(url){if(url)cache.delete(url);else cache.clear();}
