import { inTrainingArea } from './training-site'
import type { RegisterObstacle } from './fauna/forest'
import * as T from 'three/webgpu'
import { Masonry, rng, shade } from '../masonry'
import { FoliageBatch, makeBotanyHelpers, PALETTES, type SharedFoliageMaterials } from './foliage-kit'
import { groundAt, shore, mapPoint } from './coast'
import { buildOrchard } from './orchard'
import { roadEdgeDistance, VILLAGE_ROADS } from './paths'
import { crestHeight } from './perimeter'
import { disposeGroup, insideAnyLot, ORCHARD, VILLAGE_BOUNDS, VILLAGE_GATES, type VillageLayer } from './types'

interface PlantingZone {
  xmin: number
  xmax: number
  zmin: number
  zmax: number
}

function inZone(zone: PlantingZone, x: number, z: number) {
  return x >= zone.xmin && x < zone.xmax && z >= zone.zmin && z < zone.zmax
}

export function nearVillageRoad(x: number, z: number, extraPad = 0): boolean {
  return roadEdgeDistance(x, z) <= extraPad
}

export function nearAnyGate(x: number, z: number, radius = 4.5): boolean {
  const r2 = radius * radius
  for (const gate of VILLAGE_GATES) {
    if ((x - gate.x) ** 2 + (z - gate.z) ** 2 <= r2) return true
  }
  return false
}

function insideCentralCourtyard(x: number, z: number): boolean {
  return x >= -24 && x <= 27 && z >= -20 && z <= 32
}

/** A broken fringe follows the track edge, leaving the central path bare at every gate. */
function addRoadVerge(batch: FoliageBatch, zone: PlantingZone, seed: number) {
  const random = rng(seed)
  const b = makeBotanyHelpers(random)
  for (const { width, route } of VILLAGE_ROADS) {
    for (let i = 1; i < route.length; i++) {
      const [ax, az] = route[i - 1]
      const [bx, bz] = route[i]
      const length = Math.hypot(bx - ax, bz - az)
      const dx = (bx - ax) / length
      const dz = (bz - az) / length
      for (let t = random(); t < length; t += b.range(0.46, 1.48)) {
        const edge = (width / 2 + b.range(0.1, 0.74)) * b.pick([-1, 1])
        const x = ax + dx * t - dz * edge
        const z = az + dz * t + dx * edge
        if (!inZone(zone, x, z) || insideAnyLot(x, z, 0.35) || nearVillageRoad(x, z)) continue
        const atGate = nearAnyGate(x, z, 6.5)
        const size = atGate ? 0.24 : b.range(0.32, 0.56)
        const p = new T.Vector3(x, groundAt(x,z), z)
        for (let k = 0; k < 11; k++) {
          const q = b.scatter(p, 0.48, 0, 0.48)
          const h = size * b.range(0.6, 1.25)
          const angle = random() * Math.PI * 2
          b.spray(batch, q, b.vector(angle, h * 0.46, h), h * 1.47, b.pick([8, 9, 10]), b.tone(PALETTES.grass, b.range(0.85, 1.8)), 0.016)
          if (k % 3 === 0 && random() < 0.22) {
            b.spray(batch, q, b.vector(angle, 0.16, h + 0.17), 0.33, b.pick([11, 11, 12]), new T.Color(1.5, 1.45, 1.36), 0.018)
          }
        }
        if (!atGate && random() < 0.31) b.addBush(batch, p, b.range(0.36, 0.67), b.pick([PALETTES.oak, PALETTES.deep]), 0)
      }
    }
  }
}

// Patches cross the crest in a few places. Leave lengths of exposed masonry
// between them and keep the approaches at both sides of a gate free.
function addWallPlants(batch: FoliageBatch, zone: PlantingZone, seed: number) {
  const random = rng(seed)
  const b = makeBotanyHelpers(random)
  const {xmin,xmax,zmin,zmax,groundY} = VILLAGE_BOUNDS
  const west = zone.xmin === xmin, north = zone.zmin === zmin
  for (const alongX of [true, false]) {
    const fixed = alongX ? (north ? zmin : zmax) : (west ? xmin : xmax)
    const start = alongX ? zone.xmin : zone.zmin
    const end = alongX ? zone.xmax : zone.zmax
    const point = (u: number, offset: number, y = 0) => alongX
      ? new T.Vector3(u,groundY + y,fixed + offset)
      : new T.Vector3(fixed + offset,groundY + y,u)
    for (let center = start + 1; center < end; center += b.range(4.1, 9.8)) {
      const side = b.pick([1,-1])
      const radius = b.range(1.4, 3.7)
      const creeper = random() < 0.69
      const palette = b.pick([PALETTES.deep, PALETTES.oak, PALETTES.willow])
      for (let t = -1; t < 1; t += b.range(0.095, 0.26)) {
        const u = center + t * radius
        const root = point(u,0)
        if (nearAnyGate(root.x, root.z, 4.7)) continue
        const fullness = 1 - t * t
        const h = 0.3 + fullness * b.range(0.51, 1.26)
        const p = point(u,(random() < 0.72 ? side : -side) * b.range(0.41, 1.24))
        if (nearVillageRoad(p.x, p.z, 0.54)) continue
        b.addBush(batch, p, h, palette, random() < 0.16 ? 11 : 0)
        if (creeper && fullness > 0.46) {
          const crest = crestHeight(u)
          b.addBush(batch, point(u,0,crest - 0.12), b.range(0.29, 0.56), palette, 0)
          for (const face of [-1,1]) {
            const tip = point(u,face*0.285,crest+0.06)
            const reach = b.range(0.24,0.89)
            const axis = point(u+b.range(-0.23,0.23),face*0.44,crest-reach).sub(tip)
            b.spray(batch,tip,axis,0.66,b.pick([1,6,7]),b.tone(palette,1.37),0.016)
          }
        }
        for (let j = 0; j < 11; j++) {
          const q = b.scatter(p,0.98,0,0.98)
          const size = b.range(0.2,0.56)
          b.spray(batch,q,b.vector(j*2.4,size*0.65,size),size*1.78,b.pick([8,9,10]),b.tone(PALETTES.grass,1.42),0.018)
        }
      }
    }
  }
}

// Low islands of foliage between the farm tracks, at the gable ends and in
// corners of the fenced plots. Only the outside of the orchard is planted.
const gardenBeds = [
  [-57.4,15.3,4.8,2.4], [-53.7,19.6,3.4,2.5], [-47.1,24.3,2.4,2.9],
  [-42.6,41.8,4.1,2.8], [-63,41.8,2.4,3.2], [-51.3,44.2,3.1,2.3],
  [ORCHARD.xmin-1.4,ORCHARD.zmin+3.1,1.1,3.7], [ORCHARD.xmin+3.5,ORCHARD.zmax+1,3.8,0.77],
  [ORCHARD.xmax-3.8,ORCHARD.zmin-1.2,3.4,0.92], [ORCHARD.xmax-2,ORCHARD.zmax+1.1,2.3,0.84],
  [-35.4,15.8,1.9,3.5], [-42.1,12.4,3.4,2.3], [-28,14.6,1.2,3.3],
  [-25.5,-6.8,4.1,2.8], [-30.1,-22.6,1.3,2.3], [-42.1,-9,4.7,1.5],
  [-15.4,-26,2.4,4.8], [19.3,-26.8,2.6,3.9], [21.7,-13.3,3.2,3.3],
  [35.4,14.7,2.9,3.8], [11.4,25.3,2.1,3.4], [15.2,30.1,3.1,3.8],
  [23.4,30.3,2.2,1.3], [25.3,45.4,4.1,2.9], [12.8,46.4,3.5,2.6],
]

export function buildVillageTerrain(mats: SharedFoliageMaterials, obstacle:RegisterObstacle): VillageLayer {
  const root = new T.Group()
  root.name = 'Village terrain, gardens, grass and boulders'
  const rand = rng(60412)
  const b = makeBotanyHelpers(rand)
  const { xmin, xmax, zmin, zmax, groundY } = VILLAGE_BOUNDS

  buildOrchard(root, mats)
  const earth = new Masonry()
  // Eroded river-stone & gravel clusters biased along road shoulders, junctions, gate approaches, and wall bases.
  const gravelPalette = [0xae9480, 0xd8be9a, 0x857465, 0x937a60, 0x705a49, 0xcab59a, 0x544a3d]
  let gravelPatches = 0
  for (let tries = 0; tries < 1800 && gravelPatches < 260; tries++) {
    const x = b.range(xmin - 12, xmax + 12)
    const z = b.range(zmin - 12, zmax + 12)
    if (insideCentralCourtyard(x, z) || insideAnyLot(x, z, 0.35)) continue
    const edgeD = roadEdgeDistance(x, z)
    const nearWall = Math.abs(x - xmin) < 1.8 || Math.abs(x - xmax) < 1.8 || Math.abs(z - zmin) < 1.8 || Math.abs(z - zmax) < 1.8
    const onShoulder = edgeD >= -0.7 && edgeD <= 1.45
    const atGate = nearAnyGate(x, z, 4.5) && edgeD <= 0.8
    if (!onShoulder && !nearWall && !atGate) continue
    gravelPatches++
    const k = atGate ? 0.055 : 0.04 + rand() ** 2 * 0.14
    const count = 6 + Math.floor(rand() * 5)
    for (let j = 0; j < count; j++) {
      const r = k * (0.24 + rand() ** 2 * 0.72)
      const px = x + (rand() - 0.5) * 2.2
      const pz = z + (rand() - 0.5) * 1.8
      earth.stone(px, groundY - r * 0.06, pz, r, r * 0.45, r * (0.55 + rand() * 0.45), b.pick(gravelPalette), false, rand() * 6)
    }
  }
  earth.build(root, 'Verge gravel', false, 0.94)
  const deposits = new Map<string,Masonry>()
  // Small stones and compacted patches show through the wheel tracks. Keep
  // them flush with the road and spread them in loose deposits at the bends.
  for (const { route, width } of VILLAGE_ROADS) {
    for (let j = 1; j < route.length; j++) {
      const [ax,az] = route[j-1], [bx,bz] = route[j]
      const len = Math.hypot(bx-ax,bz-az)
      const dx = (bx-ax)/len, dz = (bz-az)/len
      for (let t = rand(); t < len; t += b.range(0.77,2.26)) {
        const offset = (rand()-0.5)*width
        const x = ax+dx*t-dz*offset, z = az+dz*t+dx*offset
        if (insideAnyLot(x,z) || shore(...mapPoint(x,z))<3.4) continue
        const tile = Math.floor(x/55) + ',' + Math.floor(z/55)
        const gravel = deposits.get(tile) ?? new Masonry()
        deposits.set(tile,gravel)
        const radius = b.range(0.053,0.236)
        for (let i = 0; i < 8; i++) {
          const r = i === 0 ? radius*1.31 : radius*b.range(0.18,0.67)
          const px=x+rand()-.5, pz=z+rand()-.5
          gravel.stone(px,groundAt(px,pz)-0.004,pz,r,r*0.288,r*0.74,b.pick(gravelPalette),false,rand()*3.1)
        }
      }
    }
  }
  for(const [tile, gravel] of deposits) gravel.build(root, 'Track gravel '+tile, false, 0.94)

  // The meadows beyond the wall are culled separately from the interior gardens.
  const zones = [
    { label: 'Ground cover NW', xmin, xmax: -16, zmin, zmax: 5, clumps: 19, grassBeds: 25, rocks: 14 },
    { label: 'Ground cover SW', xmin, xmax: -4, zmin: 5, zmax, clumps: 16, grassBeds: 20, rocks: 12 },
    { label: 'Ground cover NE', xmin: -16, xmax, zmin, zmax: 5, clumps: 15, grassBeds: 21, rocks: 14 },
    { label: 'Ground cover SE', xmin: -4, xmax, zmin: 5, zmax, clumps: 17, grassBeds: 21, rocks: 13 },
    { label: 'North meadow', xmin: -97, xmax: 71, zmin: -73, zmax: zmin, clumps: 21, grassBeds: 39, rocks: 8, outer: true },
    { label: 'South meadow', xmin: -97, xmax: 71, zmin: zmax, zmax: 82, clumps: 21, grassBeds: 39, rocks: 8, outer: true },
    { label: 'West meadow', xmin: -97, xmax: xmin, zmin, zmax, clumps: 14, grassBeds: 27, rocks: 6, outer: true },
    { label: 'East meadow', xmin: xmax, xmax: 71, zmin, zmax, clumps: 14, grassBeds: 27, rocks: 6, outer: true },
  ]

  for (const [zoneIndex, zInfo] of zones.entries()) {
    const rand = rng(31815 + zoneIndex)
    const b = makeBotanyHelpers(rand)
    const verge = new FoliageBatch()
    const rocks = new FoliageBatch()
    const isOuter = zInfo.outer
    addRoadVerge(verge, zInfo, 50268 + zoneIndex)

    // Helper for placing points inside an ellipse around a bed center.
    const placeInBed = (cx: number, cz: number, rx: number, rz: number, scale = 1) => {
      const ang = rand() * Math.PI * 2
      const dist = Math.sqrt(rand()) * scale
      const x=cx + rx * Math.cos(ang) * dist, z=cz + rz * Math.sin(ang) * dist
      return new T.Vector3(x,groundAt(x,z),z)
    }

    if (!isOuter) addWallPlants(verge,zInfo,85290+zoneIndex)
    const beds = gardenBeds.filter(([x,z]) => inZone(zInfo,x,z))

    // Place the authored islands first, then small patches on free ground.
    for (let tries = 0; tries < zInfo.clumps * 8 && beds.length < zInfo.clumps + (isOuter ? 6 : 3); tries++) {
      const cx = b.range(zInfo.xmin, zInfo.xmax)
      const cz = b.range(zInfo.zmin, zInfo.zmax)
      if (isOuter && cx >= xmin - 2.2 && cx <= xmax + 2.2 && cz >= zmin - 2.2 && cz <= zmax + 2.2) continue
      if (insideCentralCourtyard(cx, cz) || inTrainingArea(cx,cz,2) || insideAnyLot(cx, cz, 0.4) || nearVillageRoad(cx, cz, 0.9) || nearAnyGate(cx, cz, 4.5)) continue
      beds.push([cx,cz,b.range(1.55,3.73),b.range(1.17,2.91)])
    }
    for (const [cx,cz,rx,rz] of beds) {
      const shrubCount = Math.ceil(5 + 1.23*rx*rz)
      const basePal = b.pick([PALETTES.olive, PALETTES.deep, PALETTES.deep, PALETTES.olive])

      for (let j = 0; j < shrubCount; j++) {
        const pos = placeInBed(cx, cz, rx, rz, 0.9)
        if (inTrainingArea(pos.x,pos.z,1) || insideAnyLot(pos.x, pos.z, 0.25) || nearVillageRoad(pos.x, pos.z, 0.45) || nearAnyGate(pos.x, pos.z, 4.5)) continue
        const flowers = rand() > 0.79 ? b.pick([11, 11, 12, 13]) : 0
        const height=b.range(0.41, 1.28)
        if(height>.68)obstacle(pos.x,pos.z,height*.74)
        b.addBush(verge, pos, height, rand() > 0.56 ? b.pick([PALETTES.oak, PALETTES.deep, PALETTES.olive]) : basePal, flowers)
      }
      // Feathered grass skirt around the shrub clump
      for (let j = 0; j < shrubCount * 7; j++) {
        const p = placeInBed(cx, cz, rx, rz, 1.45)
        if (inTrainingArea(p.x,p.z,1) || insideAnyLot(p.x, p.z, 0.1) || nearVillageRoad(p.x, p.z, 0.15)) continue
        const s = b.range(0.19, 0.56)
        const c = b.tone(PALETTES.grass, b.range(0.81, 1.83))
        const ang = rand() * Math.PI * 2
        for (let k = 0; k < 3; k++) {
          b.spray(verge, p, new T.Vector3(Math.cos(ang + k * 2.1) * s * 0.48, s * b.range(0.6, 1.25), Math.sin(ang + k * 2.1) * s * 0.48), s * b.range(1, 1.7), b.pick([8, 9, 10]), c, 0.022)
        }
        if (rand() < 0.09) {
          b.spray(verge, p, new T.Vector3(Math.cos(ang) * s * 0.33, s * 1.28, Math.sin(ang) * s * 0.33), s, rand() < 0.68 ? 11 : 12, new T.Color(1.5, 1.44, 1.37), 0.024)
        }
      }
    }

    // Broad low grassBeds + fallen autumn leaf litter along road verges.
    let grassPlaced = 0
    for (let tries = 0; tries < zInfo.grassBeds * 8 && grassPlaced < zInfo.grassBeds; tries++) {
      const cx = b.range(zInfo.xmin, zInfo.xmax)
      const cz = b.range(zInfo.zmin, zInfo.zmax)
      if (isOuter && cx >= xmin - 2 && cx <= xmax + 2 && cz >= zmin - 2 && cz <= zmax + 2) continue
      if (insideCentralCourtyard(cx, cz) || inTrainingArea(cx,cz,2) || insideAnyLot(cx, cz, 0.2) || nearVillageRoad(cx, cz, 0.3)) continue
      grassPlaced++
      const rx = b.range(2.2, isOuter ? 6.5 : 4.2)
      const rz = b.range(1.5, isOuter ? 5.8 : 3.8)
      const tufts = Math.floor(b.range(28, isOuter ? 68 : 46))
      for (let j = 0; j < tufts; j++) {
        const p = placeInBed(cx, cz, rx, rz, 1.15)
        if (inTrainingArea(p.x,p.z,1) || insideAnyLot(p.x, p.z, 0.1) || nearVillageRoad(p.x, p.z, 0.1)) continue
        const color = b.tone(b.pick([PALETTES.olive, PALETTES.grass, PALETTES.deep]), b.range(0.65, 2.15))
        const scale = b.range(0.19, 0.53)
        const flower = rand() > 0.88 ? b.pick([11, 12, 13]) : 0
        for (let k = 0; k < 5; k++) {
          const q = b.scatter(p, 0.48, 0.001, 0.48)
          const a = rand() * Math.PI * 2
          const sz = scale * b.range(0.66, 1.28)
          b.spray(verge, q, new T.Vector3(Math.cos(a) * sz * 0.45, sz, Math.sin(a) * sz * 0.45), sz * 1.58, b.pick([8, 9, 9, 10]), color, 0.016)
          if (flower && k === 0) {
            b.spray(verge, q, new T.Vector3(Math.cos(a) * 0.18, sz + 0.25, Math.sin(a) * 0.18), 0.52, flower, new T.Color(1.54, 1.48, 1.36), 0.02)
          }
        }
        // Fallen autumn leaf litter flakes near grass margins
        if (j % 3 === 0) {
          const a = rand() * Math.PI * 2
          const lv = new T.Vector3(Math.cos(a) * b.range(0.05, 0.16), b.range(0.012, 0.032), Math.sin(a) * b.range(0.05, 0.16))
          b.spray(verge, p.clone().setY(p.y + 0.016), lv, b.range(0.05, 0.14), rand() > 0.5 ? 14 : 15, b.tone(b.pick([PALETTES.amber, PALETTES.gold, PALETTES.grass]), b.range(0.45, 1.5)), 0)
        }
      }
    }

    // Garden boulders strictly inside pockets & wall corners (never near roads or gates).
    let placedRocks = 0
    for (let tries = 0; tries < zInfo.rocks * 8 && placedRocks < zInfo.rocks; tries++) {
      const x = b.range(zInfo.xmin, zInfo.xmax)
      const z = b.range(zInfo.zmin, zInfo.zmax)
      if (isOuter && x >= xmin - 2.2 && x <= xmax + 2.2 && z >= zmin - 2.2 && z <= zmax + 2.2) continue
      if (insideCentralCourtyard(x, z) || inTrainingArea(x,z,1) || insideAnyLot(x, z, 0.7) || nearVillageRoad(x, z, 1.8) || nearAnyGate(x, z, 5.0)) continue
      placedRocks++
      const p = new T.Vector3(x, groundAt(x,z) - 0.02, z)
      const w = b.range(0.45, 1.23)
      obstacle(x,z,w*1.28)
      b.addRock(rocks, p, w, w * 0.85, w * 0.78)
      for (let j = 0; j < 4; j++) {
        const sc = w * b.range(0.14, 0.42)
        const ang = rand() * Math.PI * 2
        const dist = w * b.range(0.55, 1.15)
        b.addRock(rocks, p.clone().add(new T.Vector3(Math.cos(ang) * dist, 0, Math.sin(ang) * dist)), sc, sc * 0.8, sc)
      }
    }

    if (!verge.empty()) root.add(verge.mesh(mats.verge, `${zInfo.label} grass and shrubs`))
    if (!rocks.empty()) root.add(rocks.mesh(mats.bark, `${zInfo.label} boulders`))
  }

  const bounds = new T.Box3().setFromObject(root)
  return {
    name: root.name,
    bounds,
    root,
    dispose() {
      disposeGroup(root, new Set<T.Material>([mats.verge, mats.canopy, mats.bark]))
    },
  }
}
