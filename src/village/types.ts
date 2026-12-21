import * as T from 'three/webgpu'

/** Shared lifecycle contract for modular village expansion layers and regions. */
export interface VillageLayer {
  readonly name: string
  readonly bounds: T.Box3
  readonly root: T.Group
  update?: (seconds: number) => void
  dispose: () => void
}

/** Overall walled village extents in world metres (Y up, XZ ground). */
export const VILLAGE_BOUNDS = {
  xmin: -67,
  xmax: 41,
  zmin: -43,
  zmax: 52,
  groundY: -0.08,
  centerX: -13,
  centerZ: 4.5,
} as const

export interface GateSpec {
  readonly id: 'north' | 'south' | 'west' | 'east'
  readonly axis: 'x' | 'z'
  readonly x: number
  readonly z: number
  readonly width: number
}

/** Four stone-wall gate openings aligned with the village road spines. */
export const VILLAGE_GATES: readonly GateSpec[] = [
  { id: 'north', axis: 'x', x: -18.5, z: VILLAGE_BOUNDS.zmin, width: 5.8 },
  { id: 'south', axis: 'x', x: 3.0, z: VILLAGE_BOUNDS.zmax, width: 5.8 },
  { id: 'west', axis: 'z', x: VILLAGE_BOUNDS.xmin, z: 6.0, width: 5.6 },
  { id: 'east', axis: 'z', x: VILLAGE_BOUNDS.xmax, z: 6.5, width: 5.6 },
] as const

export interface LotRect {
  readonly name: string
  readonly xmin: number
  readonly xmax: number
  readonly zmin: number
  readonly zmax: number
}

export const ORCHARD = {
  name: 'Vuon Cay An Qua', xmin: -37, xmax: -19, zmin: 29.2, zmax: 47.2,
} as const

/** Reserved architectural and courtyard footprints kept clear of wild trees/shrubs. */
export const VILLAGE_LOTS: readonly LotRect[] = [
  // Existing central courtyard core
  { name: 'Plaza & Paifang', xmin: -11.5, xmax: 12.0, zmin: -10.0, zmax: 15.5 },
  { name: 'Hall & Front Towers', xmin: -11.0, xmax: 10.5, zmin: -19.5, zmax: -10.5 },
  { name: 'Market ruralHouse', xmin: -25.0, xmax: -12.0, zmin: -2.8, zmax: 6.8 },
  { name: 'Thatched Farm', xmin: 18.5, xmax: 27.5, zmin: -1.5, zmax: 10.5 },
  { name: 'West Edge Houses', xmin: -20.5, xmax: 2.0, zmin: 15.5, zmax: 33.5 },
  { name: 'East Lane House', xmin: 9.8, xmax: 16.5, zmin: -28.0, zmax: -19.5 },

  // Expanded village compounds (Master Plan v5)
  { name: 'Kho sau cho', xmin: -30.6, xmax: -24.3, zmin: 0.2, zmax: 4.5 },
  { name: 'Khu Hau Vien', xmin: -11.0, xmax: 15.8, zmin: -32.6, zmax: -17.5 },
  { name: 'Minh Duc Thu Vien', xmin: -51.5, xmax: -31.5, zmin: -34.5, zmax: -18.0 },
  { name: 'Nha Tranh & Gieng Da', xmin: -49.0, xmax: -38.0, zmin: -6.5, zmax: 4.0 },
  { name: 'Cum Nha Tay', xmin: -64.8, xmax: -50.5, zmin: 25.0, zmax: 38.0 },
  { name: 'West wing of balcony house', xmin: -27.5, xmax: -19.2, zmin: 15.0, zmax: 21 },
  ORCHARD,
  { name: 'Chuong Xe Mai Tranh', xmin: -16.6, xmax: -3.5, zmin: 31, zmax: 43 },
  { name: 'Nha Da Banh Xe', xmin: 17.5, xmax: 27.0, zmin: 17.5, zmax: 27.5 },
] as const

export function insideAnyLot(x: number, z: number, pad = 0.8): boolean {
  for (const lot of VILLAGE_LOTS) {
    if (x >= lot.xmin - pad && x <= lot.xmax + pad && z >= lot.zmin - pad && z <= lot.zmax + pad) {
      return true
    }
  }
  return false
}

/** Dispose geometries and non-shared materials inside a region root. */
export function disposeGroup(root: T.Object3D, skipMaterials?: Set<T.Material>) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  root.traverse(obj => {
    if (obj instanceof T.Mesh || obj instanceof T.LineSegments) {
      geometries.add(obj.geometry)
      const list = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of list) {
        if (m && !skipMaterials?.has(m)) materials.add(m)
      }
    }
  })
  geometries.forEach(g => g.dispose())
  materials.forEach(m => m.dispose())
  root.removeFromParent()
}
