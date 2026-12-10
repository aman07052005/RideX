export async function api(endpoint,body,signal){
 const response=await fetch('/api/demo/'+endpoint,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal});
 const result=await response.json();
 if(!response.ok)throw Error(result.message||'Demo service unavailable');return result;
}
