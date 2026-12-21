import { MathUtils, OrthographicCamera, Vector3 } from 'three/webgpu'

export const W = 1793, H = 877, PPM = 34.5
export const elevation = MathUtils.degToRad(28.35), azimuth = MathUtils.degToRad(46)
const a = Math.cos(azimuth), b = Math.sin(azimuth)
const h = Math.cos(elevation), s = Math.sin(elevation)
// Reference pixels mapped through the orthographic camera onto a horizontal plane.
export function at(u: number, v: number, y = 0) {
  const right = (u - 860) / PPM
  const forward = ((v - 397) / PPM + y * h) / s
  return new Vector3(a * right + b * forward, y, -b * right + a * forward)
}

export const VIEW_DISTANCE = 1250
export const focus = at(W/2,H/2)
export function setView(cam: OrthographicCamera, target: Vector3, yaw=azimuth, pitch=elevation) {
  cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(VIEW_DISTANCE).add(target)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
}

export function referenceCamera() {
  const cam = new OrthographicCamera(-W/(2*PPM), W/(2*PPM), H/(2*PPM), -H/(2*PPM), 0.1,2600)
  setView(cam,focus)
  return cam
}
