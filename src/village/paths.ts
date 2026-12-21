import { CatmullRomCurve3, Vector3 } from 'three/webgpu'
import { approach, crossing, world } from './coast'
import { ORCHARD, VILLAGE_GATES } from './types'

export type GroundPoint = [number, number]

// Interpolate through the gate midpoints. All subsystems use the same
// samples so wheel tracks, vegetation and the bridge decks stay aligned.
function road(width: number, points: GroundPoint[], cart = false) {
  const curve = new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)))
  const route = curve.getPoints((points.length - 1)*7).map(({x,z}): GroundPoint=>[x,z])
  return { width, route, cart }
}

// These centerlines drive the paint mask, wheel ruts, verge gravel and planting clearances.
const [north, south, west, east] = VILLAGE_GATES
export const VILLAGE_ROADS = [
  road(5.2, [
    world(-167, 7), world(-152, 4), world(-140, -7), world(-123, -9),
    world(-108, -19), world(-92, -21), world(-73, -37), world(-57, -41), [-79, 6], [west.x, west.z], [-57, 6], [-44.5, 5.9], [-34, 6],
    [-21, 8], [-14, 8.4], [-9.3, 13.3], [-3, 16.6], [4, 18.1], [13, 17.5],
    [24, 13], [29.8, 7.0], [east.x, east.z], [53, 7], world(59, 51), world(75, 48),
    world(84, 34), world(105, 25), world(112, 8), approach('east', 13), approach('east', 4),
  ], true),
  road(4.8, [[5, 18], [5.6, 28], [4, 37], [south.x, south.z], [3, 62],
    world(-41, 63), world(-49, 76), world(-63, 85), world(-69, 98), crossing(0,-10)], true),
  road(5, [
    approach('north',4), approach('north',15), world(-27,-126),
    world(-16,-107), world(8,-97), world(21,-81), world(39,-67), [-18.5, -54], [north.x, north.z], [-21, -34],
    [-24.5, -24], [-29.5, -13], [-33.5, -3], [-34.5, 6],
  ], true),

  // Narrow tracks through the peach groves. Each road meets the next
  // one along the bridge axis even when the banks change direction.
  road(3.25, [crossing(0,-10), crossing(0,10), world(-84,138), world(-67,146), world(-51,141), crossing(4,-10)]),
  road(2.6, [world(-84,138), world(-96,136), crossing(3,10), crossing(3,-10), world(-135,140), world(-145,127), crossing(1,10), crossing(1,-10), world(-121,78), world(-128,48), world(-114,23), world(-123,-9)]),
  road(2.55, [crossing(4,-10), crossing(4,10), world(4,138), world(21,142), crossing(2,10), crossing(2,-10), world(36,94), world(54,73), world(59,51)]),
  road(2.3, [world(-49,76), world(-78,68), world(-98,78), world(-121,78)]),

  // The academy faces east toward the north road.
  road(3.9, [[-21, -34], [-31, -36.5], [-48, -36.5], [-54, -31.5], [-54, -18.5], [-49, -13], [-38, -13], [-29.5, -13]]),
  road(4, [[-49, -13], [-54, -5], [-57, 6]], true),
  road(3.2, [[-31.5, -26], [-27, -26.3], [-24.2, -25.6]]),
  road(4.1, [[-21, -34], [-11, -37], [6, -38], [21.5, -34], [26.5, -24], [26.5, -12], [29.5, -4], [30.5, 6.5]], true),

  // Western homestead, orchard and cart yard. Keep the lane between the two rows of houses.
  road(4.1, [[-57, 6], [-47.4, 12], [-44.4, 18], [-38.5, 23], [-34.7, 23], [-31.8, 14], [-31.5, 7]], true),
  road(3.5, [[-56.8, 35.6], [-52.1, 39.3], [-49, 38], [-46, 32], [-43.8, 26.3], [-38.5, 23]]),
  road(3.4, [[-36.2, 23], [-29, 23], [-22, 24], [-19.8, 26.6], [-12.6, 26.8], [-6.7, 27.2], [-4.5, 31.6], [4.7, 32]], true),
  road(2.2, [[-18.7, 26.6], [-17.6, 30], [ORCHARD.xmax + 1.1, 38.2], [-17.1, 43.6], [-12, 44.8], [-5, 44.3], [3.4, 41]]),
  road(3.2, [[-5.6, 37.9], [-2.2, 38.2], [0.8, 39], [3.7, 39]], true),
  road(4, [[4, 35], [12, 38], [20, 36], [28.8, 28], [30, 17], [29.8, 7]], true),
  road(2.5, [[23.5, 25.4], [26.5, 26.7], [29, 26.5]]),

  // Footpaths at the well, the stone cottage, the threshing yard and the original plaza.
  road(2.9, [[-43.5, 0], [-43.4, 3.8], [-41, 5.8]]),
  road(3.6, [[29.5, -4], [17, -6], [11.5, -7.5]]),
  road(3.3, [[22, 3.7], [19, 6.6], [18, 11.7], [20.7, 14.4]]),
  road(5.6, [[-17, 10], [-14, 5.8], [-12.1, 3]]),
  road(4.8, [[-10, -2], [-9, -8], [4, -11], [9, -10.3], [13, -8]]),
  road(3, [[11, -7], [12.7, -0.3], [14, 7], [15, 13]]),
  road(3.5, [[3, 13.5], [11, 14], [15, 17]]),
]

const segments = VILLAGE_ROADS.flatMap(({width,route}) =>
  route.slice(1).map(([x,z],i) => {
    const [ax,az] = route[i], dx=x-ax, dz=z-az
    return { ax,az,dx,dz,r:width*.5,inv:1/(dx*dx + dz*dz),loX:Math.min(ax,x), hiX:Math.max(ax,x),loZ:Math.min(az,z),hiZ:Math.max(az,z) }
  })
)

export function roadEdgeDistance(x: number, z: number): number {
  let best = Infinity
  for (const s of segments) {
    const margin = best+s.r
    if (x<s.loX-margin || x>s.hiX+margin || z<s.loZ-margin || z>s.hiZ+margin) continue
    const dx=x-s.ax, dz=z-s.az
    const t=Math.max(0,Math.min(1,(dx*s.dx+dz*s.dz)*s.inv))
    best=Math.min(best,Math.sqrt((dx-s.dx*t)**2+(dz-s.dz*t)**2)-s.r)
  }
  return best
}
