import { gradeYard } from './training-site'
import { VILLAGE_BOUNDS } from './types'

// Coordinates on the illustrated map in metres. The village walls run
// diagonally across this frame, independent of the viewer's current orbit.
export const MAP_ANGLE = 46 * Math.PI / 180
const c = Math.cos(MAP_ANGLE), s = Math.sin(MAP_ANGLE)
const { centerX, centerZ, groundY } = VILLAGE_BOUNDS
export const WATER_Y = -.66
export const FIELD_SIZE = 376

export function world(u: number, v: number): [number, number] {
  return [centerX + c*u + s*v, centerZ - s*u + c*v]
}

export function mapPoint(x: number, z: number): [number, number] {
  return [c*(x-centerX) - s*(z-centerZ), s*(x-centerX) + c*(z-centerZ)]
}

export const landings = {
  north: { u: -53, v: -156, angle: Math.PI + .28 },
  east: { u: 133, v: -6, angle: Math.PI/2 - .22 },
}

export function approach(port: keyof typeof landings, inland: number) {
  const { u, v, angle } = landings[port]
  return world(u - Math.sin(angle)*inland, v - Math.cos(angle)*inland)
}

const { sin, cos, min, max, abs } = Math
const smooth = (t: number) => (t = min(1, max(0,t)), t*t*(3-2*t))
const blend = (a: number, b: number, t: number) => a + (b-a)*smooth(t)
const join = (a: number, b: number, r: number) => min(a,b) - max(0,r-abs(a-b))**2/(4*r)
const stream = (u: number) => 116 + 6.8*sin(u*.056+.54) + 3.5*cos(u*.119) + 2.1*sin(u*.21)
const fork = (u: number, v: number) => u + 3.9*sin(v*.148+u) + 1.8*cos(v*.33-u)
const distributaries = [-112, -21, 57]

export const bridges = [
  { u: -78, v: stream(-78), angle: -.36, width: 3.4, length: 18 },
  { u: -134, v: stream(-134), angle: -.45, width: 2.25, length: 17 },
  { u: 36, v: stream(36), angle: .45, width: 2.55, length: 18 },
  ...distributaries.slice(0,2).map((u,i) => ({
    u: fork(u,141), v: 141, angle: Math.PI/2+(i ? .29 : -.29), width: 2.3, length: 16,
  })),
]

export function crossing(i: number, along: number) {
  const {u,v,angle} = bridges[i]
  return world(u+sin(angle)*along, v+cos(angle)*along)
}

// Distance-like field shared by terrain, surf, gravel, roads and planting.
// Positive is land. Smooth unions round the coves at stream junctions.
export function shore(u: number, v: number): number {
  const a = landings.north, b = landings.east
  const top = blend((u-a.u)*sin(a.angle)+(v-a.v)*cos(a.angle), -156-v+4*sin(.067*u)+1.9*cos(.19*u), (abs(u-a.u)-8)/14)
  const right = blend((b.u-u)*sin(b.angle)+(b.v-v)*cos(b.angle), 133-u+5*sin(v*.054)+3*cos(v*.136), (abs(v-b.v)-8)/16)
  const bottom = 161-v + 3.5*cos(.068*u) + 3.2*cos(.157*u)
  const left = u+172+5*sin(.094*v)+2.5*cos(.181*v)
  let d = join(join(-top,bottom,15),join(right,left,16),44)
  if (v > 78) {
    // Channel ends at the east fork, leaving a headland behind the ferry.
    let channel = Math.hypot(max(0,u-57), v-stream(min(u,57))) - 5.2 - 1.26*sin(u*.15)
    for (const arm of distributaries) {
      const branch = Math.hypot(u-fork(arm,v),max(0,stream(arm)-v)) - 3.6 - .77*cos(v*.42+arm)
      channel = join(channel,branch,4.6)
    }
    d = join(d,channel,7)
    for (const bridge of bridges) {
      const du = u-bridge.u, dv = v-bridge.v
      if (abs(du)>14 || abs(dv)>14) continue
      const depth = du*sin(bridge.angle)+dv*cos(bridge.angle)
      const across = du*cos(bridge.angle)-dv*sin(bridge.angle)
      // Cut the banks to the timber abutments, leaving a flat approach.
      d = blend(abs(depth)-bridge.length*.5+3.6,d,max((abs(across)-2.2)/5.8,(abs(depth)-9.5)/5.5))
    }
  }
  const dock = min(Math.hypot(u-a.u,v-a.v),Math.hypot(u-b.u,v-b.v))
  const ripple = sin(u*.64+v*.41)*.68 + sin(v*1.1-u*.29)*.48 + cos(u*2.17+v*1.5)*.23
  return d + ripple*smooth((dock-7)/5)
}

export function landHeight(u: number, v: number, d = shore(u,v)) {
  // Silt below the waterline, grassy banks and low wooded ridges outside
  // the level building plots. Flatten both the piers and the bridge ends.
  if (d<0) return WATER_Y + max(-1.5,d*.48)
  const hills = smooth((Math.hypot(u,v)-86)/43)*smooth((d-6)/16)
  const natural=blend(WATER_Y, groundY, d/2) + hills * (1.15 + .66*sin(u*.094+v*.054) + .62*cos(v*.133-u*.064) + .31*sin(u*.219)*sin(v*.234))
  return gradeYard(...world(u,v),natural)
}

export function groundAt(x: number,z: number) {
  return landHeight(...mapPoint(x,z))
}

export function reserved(u: number,v: number,pad = 0) {
  return Object.values(landings).some(p => Math.hypot(u-p.u,v-p.v) < 10+pad) ||
    bridges.some(p => Math.hypot(u-p.u,v-p.v) < p.length*.52+pad)
}
