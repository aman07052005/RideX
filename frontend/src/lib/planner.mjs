import { vehicles } from './demo.mjs';
export const cities = [
 {id:'delhi',name:'Delhi',region:'Delhi NCR'},
 {id:'mumbai',name:'Mumbai',region:'Maharashtra'},
 {id:'bengaluru',name:'Bengaluru',region:'Karnataka'},
 {id:'hyderabad',name:'Hyderabad',region:'Telangana'},
 {id:'chennai',name:'Chennai',region:'Tamil Nadu'},
 {id:'kolkata',name:'Kolkata',region:'West Bengal'},
];
const delhi = [
 {id:'cp',name:'Connaught Place',area:'Central Delhi',lat:28.6315,lng:77.2167},
 {id:'gate',name:'India Gate',area:'Kartavya Path',lat:28.6129,lng:77.2295},
 {id:'metro',name:'New Delhi Railway Station',area:'Ajmeri Gate',lat:28.6424,lng:77.2193},
 {id:'lodhi',name:'Lodhi Garden',area:'Lodhi Road',lat:28.5931,lng:77.2197},
 {id:'humayun',name:"Humayun’s Tomb",area:'Nizamuddin',lat:28.5933,lng:77.2507},
 {id:'khan',name:'Khan Market',area:'Central Delhi',lat:28.6001,lng:77.2270},
 {id:'redfort',name:'Red Fort',area:'Old Delhi',lat:28.6562,lng:77.2410}
];
// Approximate public landmark coordinates; no visitor location is requested.
const groups = {
 delhi,
 mumbai:[
  {id:'mum-cst',name:'Chhatrapati Shivaji Maharaj Terminus',area:'Fort',lat:18.9401,lng:72.8353},
  {id:'mum-gateway',name:'Gateway of India',area:'Colaba',lat:18.9220,lng:72.8347},
  {id:'mum-marine',name:'Marine Drive',area:'Churchgate',lat:18.9432,lng:72.8235},
  {id:'mum-bandra',name:'Bandra Railway Station',area:'Bandra',lat:19.0546,lng:72.8406},
  {id:'mum-juhu',name:'Juhu Beach',area:'Juhu',lat:19.0988,lng:72.8267},
 ],
 bengaluru:[
  {id:'blr-cubbon',name:'Cubbon Park',area:'Central Bengaluru',lat:12.9763,lng:77.5929},
  {id:'blr-lalbagh',name:'Lalbagh Botanical Garden',area:'Mavalli',lat:12.9507,lng:77.5848},
  {id:'blr-palace',name:'Bangalore Palace',area:'Vasanth Nagar',lat:12.9987,lng:77.5920},
  {id:'blr-mg',name:'MG Road Metro Station',area:'MG Road',lat:12.9757,lng:77.6067},
  {id:'blr-majestic',name:'KSR Bengaluru Railway Station',area:'Majestic',lat:12.9780,lng:77.5695},
 ],
 hyderabad:[
  {id:'hyd-charminar',name:'Charminar',area:'Old City',lat:17.3616,lng:78.4747},
  {id:'hyd-museum',name:'Salar Jung Museum',area:'Darulshifa',lat:17.3716,lng:78.4803},
  {id:'hyd-tank',name:'Tank Bund',area:'Hussain Sagar',lat:17.4194,lng:78.4816},
  {id:'hyd-golconda',name:'Golconda Fort',area:'Ibrahim Bagh',lat:17.3833,lng:78.4011},
  {id:'hyd-hitec',name:'HITEC City Metro Station',area:'Madhapur',lat:17.4484,lng:78.3832},
 ],
 chennai:[
  {id:'che-central',name:'Chennai Central Railway Station',area:'Park Town',lat:13.0827,lng:80.2757},
  {id:'che-marina',name:'Marina Beach',area:'Triplicane',lat:13.0500,lng:80.2824},
  {id:'che-temple',name:'Kapaleeshwarar Temple',area:'Mylapore',lat:13.0336,lng:80.2697},
  {id:'che-museum',name:'Government Museum',area:'Egmore',lat:13.0704,lng:80.2575},
  {id:'che-guindy',name:'Guindy Railway Station',area:'Guindy',lat:13.0067,lng:80.2120},
 ],
 kolkata:[
  {id:'kol-victoria',name:'Victoria Memorial',area:'Maidan',lat:22.5448,lng:88.3426},
  {id:'kol-park',name:'Park Street Metro Station',area:'Park Street',lat:22.5547,lng:88.3503},
  {id:'kol-howrah',name:'Howrah Railway Station',area:'Howrah',lat:22.5839,lng:88.3424},
  {id:'kol-museum',name:'Indian Museum',area:'Chowringhee',lat:22.5580,lng:88.3507},
  {id:'kol-science',name:'Science City',area:'East Kolkata',lat:22.5392,lng:88.3959},
 ],
};
export const landmarks = cities.flatMap(city=>groups[city.id].map(p=>({...p,cityId:city.id})));
export const cityLandmarks = cityId=>landmarks.filter(p=>p.cityId===cityId);
export const sameCityPair = (a,b)=>Boolean(a&&b&&a.id!==b.id&&a.cityId&&a.cityId===b.cityId);
export function cityTripStats(history){
 return cities.map(city=>{const rides=history.filter(r=>(r.cityId||landmarks.find(p=>p.id===r.fromId)?.cityId)===city.id),completed=rides.filter(r=>r.status==='completed');return {...city,total:rides.length,completed:completed.length,earnings:completed.reduce((sum,r)=>sum+r.fare,0)};});
}
export function estimate(a,b){
 if(!sameCityPair(a,b))return null;
 const rad=x=>x*Math.PI/180;
 const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;
 const distance=Math.max(.1,Math.round(6371*2*Math.asin(Math.min(1,Math.sqrt(h)))*1.35*10)/10);
 return {distance,minutes:Math.max(5,Math.ceil(distance*4)),source:'estimate'};
}
export function fareFor(route,v){
 if(!route||!v||!Number.isFinite(route.distance)||route.distance<=0||!Number.isFinite(route.minutes)||route.minutes<=0)return null;
 const distanceCost=route.distance*v.km,timeCost=route.minutes*v.minute;
 return {...route,base:v.base,distanceCost,timeCost,fare:Math.round(v.base+distanceCost+timeCost)};
}
export function recommendations(route,party,priority){
 if(!Number.isInteger(party)||party<1||party>4||!route)return [];
 return vehicles.filter(v=>v.seats>=party).map(v=>({...v,...fareFor(route,v)})).sort((a,b)=>priority==='comfort'?b.seats-a.seats||a.fare-b.fare:a.fare-b.fare);
}
export function splitFare(fare,party){
 if(!Number.isInteger(fare)||fare<0||!Number.isInteger(party)||party<1||party>4)return [];
 return Array.from({length:party},(_,i)=>Math.floor(fare/party)+(i<fare%party?1:0));
}
