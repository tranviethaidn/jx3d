import * as T from 'three/webgpu'
import { ruralHouse } from './house/model'
import { at } from './space'
import { roofChannels } from './runoff'

// The standalone house is the single source for the new market compound.
// Its workshop midpoint replaces the old market threshold in the courtyard.
export const MARKET_PLACEMENT = {
  scale:new T.Vector3(.72,.88,.77),
  yaw:.008,
  threshold:{u:403,v:235,y:-.08},
  localAnchor:new T.Vector3(10.7,0,6.2)
}

export function courtyardMarket(scene:T.Scene){
  const house=ruralHouse({presentation:false,recordChannels:roofChannels})
  house.root.name='Western market · L-shaped rural house'
  house.root.scale.copy(MARKET_PLACEMENT.scale)
  house.root.rotation.y=MARKET_PLACEMENT.yaw
  const offset=MARKET_PLACEMENT.localAnchor.clone()
    .multiply(MARKET_PLACEMENT.scale).applyAxisAngle(new T.Vector3(0,1,0),MARKET_PLACEMENT.yaw)
  house.root.position.copy(at(MARKET_PLACEMENT.threshold.u,MARKET_PLACEMENT.threshold.v,MARKET_PLACEMENT.threshold.y)).sub(offset)
  for(const [x,z] of [[7.6,4.9],[10.5,4.9],[13.1,4.8]]){
    const light=new T.PointLight(0xffcb80,7.5,4.8,2)
    light.position.set(x,2.12,z)
    house.root.add(light)
  }
  scene.add(house.root)
  return house
}
