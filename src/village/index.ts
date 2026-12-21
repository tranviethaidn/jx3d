import { buildTraining } from './training'
import * as T from 'three/webgpu'
import { buildWildlife } from './fauna'
import { Forest } from './fauna/forest'
import { buildVillageBuildings } from './buildings'
import { createSharedFoliageMaterials } from './foliage-kit'
import { buildVillagePerimeter } from './perimeter'
import { buildVillageTerrain } from './terrain'
import { buildVillageTrees } from './trees'
import { buildWaterfront } from './waterfront'
import type { VillageLayer } from './types'

export interface MountedVillage {
  readonly root: T.Group
  readonly wildlife: ReturnType<typeof buildWildlife>
  readonly layers: readonly VillageLayer[]
  addLayer: (layer: VillageLayer) => void
  update: (seconds: number) => void
  dispose: () => void
}

/**
 * Mount the village expansion stages around the existing central courtyard:
 * 1. Dry-stone perimeter wall + 4 gates
 * 2. Orchard ridges, garden fences, ground cover and boulders
 * 3. Orchard trees, village accent maples and outer forest ring
 * 4. Architectural compounds and lot fixtures
 * 5. Ferry landings, island crossings and tidal water
 * 6. North training terrace and equipment
 * 7. Free-roaming forest animals
 */
export function mountVillage(scene: T.Scene, seed=84261): MountedVillage {
  const root = new T.Group()
  root.name = 'Village expansion'
  const foliageMaterials = createSharedFoliageMaterials()

  const forest=new Forest()
  const layers: VillageLayer[] = [
    buildVillagePerimeter(),
    buildVillageTerrain(foliageMaterials, forest.add),
    buildVillageTrees(foliageMaterials, forest.add),
    buildVillageBuildings(foliageMaterials),
    buildWaterfront(foliageMaterials, forest.add),
    buildTraining(foliageMaterials),
  ]

  const wildlife=buildWildlife(forest,seed)
  layers.push(wildlife.layer)
  for (const layer of layers) root.add(layer.root)
  scene.add(root)

  return {
    root,
    wildlife,
    layers,
    addLayer(layer) {
      layers.push(layer)
      root.add(layer.root)
    },
    update(seconds: number) {
      foliageMaterials.setTime(seconds)
      for (const layer of layers) layer.update?.(seconds)
    },
    dispose() {
      for (const layer of layers) layer.dispose()
      foliageMaterials.dispose()
      root.removeFromParent()
    },
  }
}
