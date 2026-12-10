export const places = [
  { name: 'Central Station', x: 96, y: 102 },
  { name: 'Riverside Park', x: 408, y: 76 },
  { name: 'Market Square', x: 285, y: 203 },
  { name: 'Tech District', x: 468, y: 310 },
  { name: 'City Museum', x: 127, y: 305 },
];
export const vehicles = [
  { id: 'moto', name: 'Moto', icon: 'ri-motorbike-line', seats: 1, base: 20, km: 8, minute: 1.5 },
  { id: 'auto', name: 'Auto', icon: 'ri-taxi-line', seats: 3, base: 30, km: 10, minute: 2 },
  { id: 'car', name: 'Comfort', icon: 'ri-car-line', seats: 4, base: 50, km: 15, minute: 3 },
];
export function quote(from, to, vehicle) {
  if (!from || !to || from === to || !vehicle) return null;
  const distance = Math.round(Math.hypot(from.x - to.x, from.y - to.y) / 35 * 10) / 10;
  if (!Number.isFinite(distance) || distance <= 0) return null;
  const minutes = Math.max(4, Math.ceil(distance * 3));
  const distanceCost = distance * vehicle.km;
  const timeCost = minutes * vehicle.minute;
  return { distance, minutes, base: vehicle.base, distanceCost, timeCost, fare: Math.round(vehicle.base + distanceCost + timeCost) };
}
export const nextStatus = { requested: 'assigned', assigned: 'arrived', arrived: 'ongoing', ongoing: 'completed' };
export function advance(ride, action, now = new Date().toISOString()) {
  if (!ride || ['completed', 'cancelled'].includes(ride.status)) return ride;
  if (action === 'cancel' && ride.status !== 'ongoing') return { ...ride, status: 'cancelled', endedAt: now };
  if (action !== 'next') return ride;
  const status = nextStatus[ride.status];
  return status ? { ...ride, status, ...(status === 'completed' ? { endedAt: now } : {}) } : ride;
}
export function stats(history) {
  const completed = history.filter(r => r.status === 'completed');
  const rated = completed.filter(r => Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5);
  return { total: history.length, completed: completed.length, earnings: completed.reduce((sum,r)=>sum+r.fare,0), average: rated.length ? rated.reduce((sum,r)=>sum+r.rating,0)/rated.length : 0 };
}
