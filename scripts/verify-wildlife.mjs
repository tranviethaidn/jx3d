import {createServer} from 'vite'
import {MeshStandardMaterial} from 'three/webgpu'
import {strict as assert} from 'node:assert'

const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'})
try {
  const {inTrainingArea}=await server.ssrLoadModule('/src/village/training-site.ts')
  const {Forest,Wildlife}=await server.ssrLoadModule('/src/village/fauna/forest.ts')
  const {buildVillageTerrain}=await server.ssrLoadModule('/src/village/terrain.ts')
  const {buildVillageTrees}=await server.ssrLoadModule('/src/village/trees.ts')
  const {buildWaterfront}=await server.ssrLoadModule('/src/village/waterfront.ts')
  const {VILLAGE_BOUNDS:wall}=await server.ssrLoadModule('/src/village/types.ts')
  const {shore,mapPoint}=await server.ssrLoadModule('/src/village/coast.ts')
  const {roadEdgeDistance}=await server.ssrLoadModule('/src/village/paths.ts')

  // Reuse the actual scene generators to register rocks, shrubs and tree
  // trunks. The navigation test does not need an atlas or a GPU.
  const forest=new Forest()
  const simple=new MeshStandardMaterial()
  const mats={canopy:simple,verge:simple,bark:simple}
  for(const populate of [buildVillageTerrain,buildVillageTrees,buildWaterfront]){
    populate(mats,forest.add).dispose()
  }
  simple.dispose()

  for(const seed of [84261,2308,111]){
    const pack=new Wildlife(forest,seed)
    const start=pack.animals.map(a=>[a.x,a.z,a.heading])
    const counts={deer:0,pig:0,cat:0}
    for(const a of pack.animals)counts[a.kind]++
    assert.deepEqual(counts,{deer:36,pig:36,cat:36})
    let near=Infinity,road=Infinity,water=Infinity
    for(let i=0;i<=1200;i++){
      pack.advance(i/4)
      for(const [j,a] of pack.animals.entries()){
        const {x,z}=a
        assert(x<wall.xmin||x>wall.xmax||z<wall.zmin||z>wall.zmax)
        assert(!inTrainingArea(x,z,1.33),'Wildlife crossed training yard or entrance')
        assert(forest.free(x,z,1.33),'Blocked by vegetation or terrain')
        water=Math.min(water,shore(...mapPoint(x,z)))
        if(i%4===0)road=Math.min(road,roadEdgeDistance(x,z))
        for(let k=0;k<j;k++){
          const b=pack.animals[k]
          near=Math.min(near,(x-b.x)**2+(z-b.z)**2)
        }
      }
    }
    const moved=pack.animals.map(a=>a.distance)
    assert(Math.min(...moved)>0,'Animal did not leave its spawn')
    assert(near>2.12**2 && water>6 && road>1)
    console.log(JSON.stringify({seed,counts,seconds:300,water,road,nearestPair:Math.sqrt(near),leastTravel:Math.min(...moved)}))
    const final=pack.animals.map(a=>[a.x,a.z,a.heading])
    pack.advance(0)
    assert.deepEqual(pack.animals.map(a=>[a.x,a.z,a.heading]),start)
    pack.advance(300)
    assert.deepEqual(pack.animals.map(a=>[a.x,a.z,a.heading]),final)
  }
}finally{await server.close()}
