import { inTrainingArea, yard } from './training-site'
import type { RegisterObstacle } from './fauna/forest'
import * as T from 'three/webgpu'
import { rng } from '../masonry'
import { azimuth, elevation } from '../space'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import { groundAt, reserved, shore, world } from './coast'
import { nearAnyGate, nearVillageRoad } from './terrain'
import { disposeGroup, insideAnyLot, ORCHARD, VILLAGE_BOUNDS, VILLAGE_GATES, type VillageLayer } from './types'

type TreePoint = [x: number, z: number, height: number, spread: number, palette: number[]]

const { oak, willow, deep, olive, ochre, maple, blossom } = PALETTES
const woodland = [oak, oak, willow, willow, deep, deep, olive, ochre]

// Inside the walls, leave the rooflines and the vegetable beds readable from
// the southeast. Young trees follow the edges of the lanes in little groups.
const villageGroves: TreePoint[] = [
  // Academy orchard wall and the well lane
  [-61.4, -37.5, 8.1, 4.1, deep], [-57.4, -36.5, 4.4, 2.3, olive],
  [-59.7, -23, 6.8, 3.6, willow], [-62.8, -18, 5.1, 2.5, oak],
  [-46, -40.3, 4.4, 2, maple], [-41.8, -40.3, 3.2, 1.6, willow],
  [-60.8, -6.5, 7.4, 3.1, oak], [-57, -10.6, 4.6, 2.4, olive],
  [-44.7, -9.3, 4, 2, maple], [-40.1, -8.7, 4.7, 2.5, oak],
  [-36.5, -8.8, 3.4, 1.8, willow], [-28.7, -31.5, 3.5, 1.5, maple],
  [-24.5, -12.7, 6.3, 2.8, oak], [-20, -17.2, 5, 2.2, deep],
  [-16.9, -27, 5.6, 2.8, willow], [-14.1, -23.8, 3.6, 1.8, olive],
  [-27.9, -5.7, 4.1, 1.9, maple], [-24.8, -4.9, 3.4, 1.8, olive],
  [-37.2, 14.1, 5.2, 2.7, willow], [-41, 11.7, 3.9, 1.9, maple],
  [-28, 12.9, 3.6, 1.8, oak],

  // Trees behind the western homestead, then the orchard's far boundary
  [-62.4, 22.9, 5.4, 2.7, blossom], [-58.9, 15.9, 6.6, 3.3, oak],
  [-54.6, 17.4, 4.8, 2.5, willow], [-51.6, 20, 3.7, 1.9, maple],
  [-46.4, 23.8, 5.8, 2.8, deep], [-41, 28.2, 3.1, 1.6, olive],
  [-48.6, 27.4, 2.8, 1.5, oak], [-63.4, 42.8, 4.4, 2.2, oak],
  [-59.4, 48.6, 6.8, 3.1, deep], [-54.1, 46.2, 3.8, 1.9, olive],
  [-44.1, 42.3, 4.6, 2.6, willow], [-40.6, 40.8, 3.5, 1.8, oak],
  [-39.4, 32.4, 3.3, 1.6, olive], [-34.5, 49.5, 2.7, 1.4, deep],
  [-23.6, 26.9, 3.1, 1.5, maple], [-21.7, 49.3, 2.9, 1.45, oak],
  [-10.1, 48.2, 3.2, 1.7, olive],

  // Rear court, eastern shelterbelt and the bend past the thatch farm
  [9.2, -27.2, 3.2, 1.35, olive], [19.7, -27.5, 4.3, 2, maple],
  [20.3, -22.6, 5.1, 2.5, willow], [34.7, -36.8, 8.2, 3.6, oak],
  [31.1, -31, 4.9, 2.2, deep], [38.4, -26.5, 5.5, 2.6, olive],
  [32.4, -17, 7.4, 3.6, willow], [36.2, -13.3, 5.7, 2.9, oak],
  [36.2, -3.2, 4.9, 2.4, deep], [22.2, -12.6, 3.8, 1.7, maple],
  [35.8, 15.9, 4.8, 2.2, oak], [37.8, 20.7, 3.4, 1.6, olive],

  // Low foreground in front of the stone house and the south gate road
  [10.8, 23.3, 4, 2.2, willow], [14, 25, 3, 1.6, oak],
  [14.6, 32.3, 3.8, 2, deep], [11.1, 33.5, 3, 1.5, olive],
  [12.2, 44, 5.1, 2.6, oak], [17, 46.5, 6.7, 3.3, deep],
  [20.3, 43, 3.8, 1.6, maple], [28, 44.3, 5.4, 2.7, olive],
  [34, 46.7, 6.3, 3, willow], [36, 38.2, 3.7, 1.7, oak],
]

// Reserve both the opening on the ground and its projected view between
// foreground crowns. The latter depends on tree height and camera depression.
const viewX = Math.sin(azimuth)
const viewZ = Math.cos(azimuth)
const viewDepth = 1 / Math.tan(elevation)
function masksGate(x: number, z: number, height: number, spread: number) {
  for (const gate of VILLAGE_GATES) {
    const dx = x - gate.x
    const dz = z - gate.z
    const reach = Math.max(0, Math.min(dx * viewX + dz * viewZ, height * viewDepth))
    const clearance = gate.width / 2 + spread + 1.5
    if ((dx - reach * viewX) ** 2 + (dz - reach * viewZ) ** 2 < clearance ** 2) return true
  }
  return false
}

/** Irregular copse margins and glades continue beyond the stone wall in all directions. */
function outerGroves(): TreePoint[] {
  const rand = rng(417291)
  const { range, pick } = makeBotanyHelpers(rand)
  const trees: TreePoint[] = []
  const { xmin, xmax, zmin, zmax } = VILLAGE_BOUNDS
  for (let grove = 0; grove < 655; grove++) {
    const cx = range(-172, 137)
    const cz = range(-160, 164)
    const count = Math.floor(range(2, 7))
    const radius = range(5.8, 12.4)
    const peachGrove = rand() < (cz>103 || (cx < -95 && cz>9) ? .74 : cx < -66 && cz>10 ? .29 : .028)
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + range(-0.5, 0.5)
      const offset = i === 0 ? 0 : radius * range(0.5, 1)
      const u = cx + offset * Math.cos(angle)
      const v = cz + offset * Math.sin(angle)
      if(shore(u,v)<3.35 || reserved(u,v,2.8)) continue
      const [x,z] = world(u,v)
      if (x > xmin - 2.5 && x < xmax + 2.5 && z > zmin - 2.5 && z < zmax + 2.5) continue
      const pink = peachGrove && rand()<.79
      const height = pink ? range(2.6,5.1) : i === 0 ? range(6.3, 10.3) : range(2.9, 7.5)
      const spread = height * range(0.36, 0.55)
      // A lower windbreak behind the orchard preserves a view over the south wall.
      if (z > zmax && z < zmax + 10 && x > ORCHARD.xmin && x < -8 && height > 4.4) continue
      if (masksGate(x, z, height, spread) || nearVillageRoad(x, z, spread + 0.9)) continue
      if (trees.some(([tx, tz, , r]) => (x - tx) ** 2 + (z - tz) ** 2 < ((r + spread) * 0.86) ** 2)) continue
      const leaves = pink ? blossom : pick(woodland)
      trees.push([x, z, height, spread, leaves])
    }
  }
  // Closely spaced young peach trees on the island banks and the
  // southwest slope. Keep the bridge axes open between successive groves.
  for(let i=0; i<710; i++) {
    const u=range(-170,118)
    const v=u < -94 ? range(10,165) : range(87,168)
    const d=shore(u,v)
    if(d<2.25 || (d>range(8,34) && u>-100) || reserved(u,v,.5)) continue
    const [x,z]=world(u,v)
    const h=range(2.75,5.48), r=h*range(.36,.55)
    if(nearVillageRoad(x,z,r+.76))continue
    if(trees.some(([px,pz,,s])=>(x-px)**2+(z-pz)**2<((s+r)*1.07)**2))continue
    trees.push([x,z,h,r,blossom])
  }
  return trees
}

export function buildVillageTrees(mats: SharedFoliageMaterials, obstacle:RegisterObstacle): VillageLayer {
  const root = new T.Group()
  root.name = 'Village groves and meadow trees'
  const { xmin, zmin } = VILLAGE_BOUNDS

  // Partition the belt into 54 x 47.5 m sections aligned with courtyard quadrants.
  const regions = new Map<string, TreePoint[]>()
  for (const point of [...villageGroves, ...outerGroves()]) {
    const [x, z, height, spread] = point
    if (inTrainingArea(x,z,spread*.85+1)) continue
    // Leave a sightline over the lower approach to the training stations.
    if(z>yard.z+8 && z<yard.z+11+height*1.24+spread && Math.abs(x-yard.x-1.8)<13+spread)continue
    if (nearVillageRoad(x, z, spread * 0.68) || masksGate(x, z, height, spread)) continue
    obstacle(x,z,Math.max(.44,spread*.27))
    const section = Math.floor((x - xmin) / 54) + ',' + Math.floor((z - zmin) / 47.5)
    const trees = regions.get(section) ?? []
    trees.push(point)
    regions.set(section, trees)
  }

  for (const [section, trees] of regions) {
    const timber = new FoliageBatch()
    const canopy = new FoliageBatch()
    for (const [x, z, h, spread, leaves] of trees) {
      const seed = Math.round(x * 28331 + z * 751)
      const b = makeBotanyHelpers(rng(seed))
      const distant = x < xmin || x > VILLAGE_BOUNDS.xmax || z < zmin || z > VILLAGE_BOUNDS.zmax
      b.addTree(timber, canopy, x, z, h, spread, leaves, distant ? 1.34 : 1.11, groundAt(x,z) - 0.057, false, distant)
      // Grow low suckers, fern sprays and wildflowers on one side of each root.
      const slope = b.range(0, 2 * Math.PI)
      const count = Math.floor(b.range(2, 7))
      for (let i = 0; i < count; i++) {
        const a = slope + b.range(-1.4, 1.4)
        const distance = b.range(0.2, spread + 1.2)
        const px = x + Math.cos(a) * distance
        const pz = z + Math.sin(a) * distance
        if (inTrainingArea(px,pz,1) || insideAnyLot(px, pz, 0.25) || nearAnyGate(px, pz, 5) || nearVillageRoad(px, pz, 0.7)) continue
        const y=groundAt(px,pz)
        if(y<-.26) continue
        const p = new T.Vector3(px, y-.025, pz)
        const flowers = i === 1 ? 11 : 0
        const height=b.range(0.35, 1.17)
        if(height>.7)obstacle(px,pz,height*.63)
        b.addBush(canopy, p, height, b.pick([oak, deep, olive]), flowers)
        for (let tuft = 0; tuft < 6; tuft++) {
          const pos = b.scatter(p, 0.8, 0, 0.8)
          const size = b.range(0.24, 0.63)
          b.spray(canopy, pos, b.vector(a + tuft, size * 0.47, size), size * 1.7, b.pick([8, 9, 10]), b.tone(PALETTES.grass, 1.4), 0.022)
        }
      }
    }
    root.add(timber.mesh(mats.bark, 'Grove timber ' + section))
    root.add(canopy.mesh(mats.canopy, 'Grove foliage ' + section))
  }

  return {
    name: root.name,
    bounds: new T.Box3().setFromObject(root),
    root,
    dispose() {
      disposeGroup(root, new Set<T.Material>([mats.canopy, mats.bark]))
    },
  }
}
