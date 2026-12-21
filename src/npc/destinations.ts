// World metres, +Z forward. These stops describe passages and interactions.
// The approved spawn coordinates stay in positions.ts. A floor is the top of
// a specific tread, sill or board where the surrounding dirt is lower.
export type Stop = {
  x:number
  z:number
  yaw?:number
  kind:'via'|'inside'|'outside'|'pick'|'meet'|'search'
  floor?:number
}

const east=Math.PI/2, west=-east, north=Math.PI
const via=(x:number,z:number,floor?:number):Stop=>({kind:'via',x,z,floor})
const inside=(x:number,z:number,yaw:number,floor:number):Stop=>({kind:'inside',x,z,yaw,floor})

export const faceOut:Record<number,number>={
  4:east, 10:.18, 13:.32, 14:-.64, 32:east,
  8:1.7, 9:-1.44, 15:west, 25:.52, 28:north-.45, 31:north,
}

export const destinations:Record<number,Stop[]>={
  // Academy entrance. The host starts on the middle step and passes
  // between the columns to the boarded passage over the stone plinth.
  4:[
    via(-32.28,-26.90,.328),
    via(-32.68,-26.90,.4295),
    inside(-35.05,-26.26,west+.40,.4295),
  ],
  // Storehouse centre bay. The raised timber sill sits behind the porch.
  10:[
    via(-27.95,4.73,-.08),
    via(-27.95,4.36,.052),
    via(-27.95,4.01,.164),
    via(-27.95,3.67,.164),
    via(-27.95,3.36,.2685),
    via(-27.95,3.03,.164),
    inside(-27.95,2.26,north-.68,.164),
  ],
  // Pass the right end of the existing display table and angle back left
  // of the timber post into the open market bay, facing its stock shelves.
  13:[
    via(-15.32,3.93),
    via(-15.33,3.33),
    via(-15.62,2.83),
    via(-16.06,2.55,-.05668),
    inside(-16.15,1.66,north+.18,-.05668),
  ],
  // Main hall. Use the centre of each stone tread and keep right of the
  // ceramics table inside the doors. The interior floor is raised again.
  14:[
    via(1.42,-9.59),
    via(1.405,-10.034,.150),
    via(1.397,-10.348,.276),
    via(1.389,-10.664,.402),
    via(1.381,-10.979,.528),
    via(1.37,-11.39,.530),
    via(1.50,-11.65,.530),
    via(1.67,-12.13,.6615),
    inside(1.86,-12.93,west,.6615),
  ],
  // The gap in the collapsed east wall is centred at local x = -2.18.
  // Leave the fallen roof beam on the searcher's right.
  15:[
    via(-58.1,34.55),
    via(-59.79,35.13),
    via(-60.25,35.13,-.08),
    via(-60.68,35.13,.08),
    {kind:'search',x:-61.87,z:35.13,yaw:west-.85,floor:.08},
  ],
  // The two pharmacists meet face to face in the lane.
  25:[{kind:'meet',x:4.02,z:23.12,yaw:0}],
  28:[{kind:'meet',x:4.02,z:24.58,yaw:north}],
  // Stand in the orchard aisle. The nearest radishes are at z ≈ 36.45,
  // the chard at z ≈ 39.75, on opposite sides of the path.
  31:[
    {kind:'pick',x:-31.87,z:37.10,yaw:-2.98},
    {kind:'pick',x:-31.81,z:39.03,yaw:0},
    {kind:'pick',x:-30.91,z:37.20,yaw:3.09},
    {kind:'pick',x:-29.71,z:39.10,yaw:.05},
  ],
  // Enter the cart yard through the gate. Cross the three existing boards
  // and turn into the eastern bay of the open barn, beside the hay.
  32:[
    via(-2.24,38.30),
    via(-3.57,37.90,-.08),
    via(-3.84,37.90,-.0055),
    via(-4.08,37.90,-.0055),
    via(-4.32,37.90,-.0055),
    via(-4.60,37.90,-.08),
    via(-5.45,38.18),
    inside(-5.49,40.41,-.86,-.08),
  ],
}
