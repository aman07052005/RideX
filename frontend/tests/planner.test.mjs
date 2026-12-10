import test from 'node:test';
import assert from 'node:assert/strict';
import {landmarks,estimate,fareFor,recommendations,splitFare} from '../src/lib/planner.mjs';
import {vehicles} from '../src/lib/demo.mjs';
const route=estimate(landmarks[0],landmarks[1]);
test('same landmark rejected',()=>assert.equal(estimate(landmarks[0],landmarks[0]),null));
test('geographic estimate is positive and symmetric',()=>{assert.ok(route.distance>0&&route.minutes>0);assert.deepEqual(route,estimate(landmarks[1],landmarks[0]));assert.equal(route.source,'estimate');});
test('passenger capacity filters unavailable vehicles',()=>{assert.deepEqual(recommendations(route,4,'budget').map(v=>v.id),['car']);assert.equal(recommendations(route,2,'budget').length,2);});
test('budget and comfort rank differently',()=>{assert.equal(recommendations(route,1,'budget')[0].id,'moto');assert.equal(recommendations(route,1,'comfort')[0].id,'car');});
test('fare reflects provided road route and preserves source',()=>{const r=fareFor({distance:10,minutes:20,source:'google'},vehicles[2]);assert.equal(r.fare,260);assert.equal(r.source,'google');});
test('split sums exactly to total and rejects invalid inputs',()=>{assert.deepEqual(splitFare(101,3),[34,34,33]);assert.equal(splitFare(101,3).reduce((a,b)=>a+b),101);assert.deepEqual(splitFare(100,0),[]);});

test('six cities have at least five distinct landmarks and valid routes',async()=>{const {cities,cityLandmarks}=await import('../src/lib/planner.mjs');assert.equal(cities.length,6);assert.equal(new Set(landmarks.map(p=>p.id)).size,landmarks.length);for(const c of cities){const places=cityLandmarks(c.id);assert.ok(places.length>=5);assert.ok(estimate(places[0],places[1]).distance>0);assert.ok(places.every(p=>p.cityId===c.id));}});
test('intercity routes rejected by shared planner',async()=>{const {cityLandmarks,sameCityPair}=await import('../src/lib/planner.mjs');const a=cityLandmarks('delhi')[0],b=cityLandmarks('mumbai')[0];assert.equal(sameCityPair(a,b),false);assert.equal(estimate(a,b),null);});
test('city activity counts completed earnings only and supports legacy rides',async()=>{const {cityTripStats}=await import('../src/lib/planner.mjs');const rows=cityTripStats([{cityId:'mumbai',status:'completed',fare:100},{cityId:'mumbai',status:'cancelled',fare:100},{fromId:'cp',status:'completed',fare:50}]);assert.equal(rows.find(c=>c.id==='mumbai').earnings,100);assert.equal(rows.find(c=>c.id==='mumbai').total,2);assert.equal(rows.find(c=>c.id==='delhi').earnings,50);});
