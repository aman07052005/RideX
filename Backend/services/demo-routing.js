const LIMIT=100; let count=0, day='',lastRequest=-Infinity,inFlight=false;
const routeCache=new Map();
const keyFor=(a,b)=>`${a.id}:${b.id}`;
const routingEnabled=()=>process.env.OSRM_ENABLED!=='false';
const error=(message,status)=>Object.assign(new Error(message),{status});
async function roadRoute(a,b,{enabled=routingEnabled(),fetcher=fetch,now=Date.now()}={}){
  if(!enabled) return null;
  if(a.cityId!==b.cityId) throw error('Select landmarks in the same city.',400);
  const key=keyFor(a,b),cached=routeCache.get(key);
  if(cached&&now-cached.at<3600000) return cached.route;
  const today=new Date(now).toISOString().slice(0,10);if(day!==today){day=today;count=0;}
  if(count>=LIMIT) throw error('Demo routing quota reached; use the estimate.',429);
  if(inFlight||now-lastRequest<1100) throw error('Routing is busy. Retry in a moment or use the estimate.',429);
  inFlight=true;lastRequest=now;count++;
  try{
    const url=`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson&steps=false&generate_hints=false`;
    const response=await fetcher(url,{headers:{'User-Agent':'RideX-Portfolio-Demo/1.0','Accept':'application/json'},signal:AbortSignal.timeout(12000)});
    if(!response.ok) throw error('Road routing is temporarily unavailable.',502);
    const payload=await response.json(),r=payload.routes?.[0],coords=r?.geometry?.coordinates;
    if(payload.code!=='Ok'||!Array.isArray(coords)||coords.length<2||coords.length>20000||!Number.isFinite(r.distance)||r.distance<=0||!Number.isFinite(r.duration)||r.duration<=0||!coords.every(c=>Array.isArray(c)&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90)) throw error('Invalid road routing response.',502);
    const route={source:'osrm',distance:Math.max(.1,Math.round(r.distance/100)/10),minutes:Math.max(1,Math.ceil(r.duration/60)),path:coords.map(([lng,lat])=>({lat,lng}))};
    routeCache.set(key,{route,at:now});return route;
  }finally{inFlight=false;}
}
module.exports={roadRoute,keyFor,routingEnabled};
