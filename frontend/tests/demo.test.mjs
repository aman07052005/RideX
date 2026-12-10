import test from 'node:test';
import assert from 'node:assert/strict';
import { places, vehicles, quote, advance, stats } from '../src/lib/demo.mjs';
test('same location cannot be booked', () => assert.equal(quote(places[0], places[0], vehicles[0]), null));
test('fare calculation and vehicle comparison', () => {
 const [m,a,c]=vehicles.map(v=>quote(places[0],places[1],v));
 assert.ok(m.fare<a.fare && a.fare<c.fare);
 assert.equal(c.fare,Math.round(c.base+c.distanceCost+c.timeCost));
});
test('ride follows lifecycle and terminal status is final', () => {
 let ride={status:'requested'};
 for (const status of ['assigned','arrived','ongoing','completed']) { ride=advance(ride,'next'); assert.equal(ride.status,status); }
 assert.equal(advance(ride,'next'),ride);
});
test('cancellation before boarding only', () => {
 assert.equal(advance({status:'assigned'},'cancel').status,'cancelled');
 assert.equal(advance({status:'ongoing'},'cancel').status,'ongoing');
});
test('analytics exclude cancelled rides and missing ratings', () => assert.deepEqual(stats([{status:'completed',fare:100,rating:5},{status:'completed',fare:50},{status:'cancelled',fare:999}]),{total:3,completed:2,earnings:150,average:5}));
