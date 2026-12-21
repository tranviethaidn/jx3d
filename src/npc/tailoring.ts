// Landmarks are measured in a 768-wide preview of each 1792 x 1024 atlas.
// These are sampling bounds, not joint positions or the widths of the body.
type Build = 'athletic'|'lean'|'regular'|'broad'|'woman'|'elder'|'matron'|'child'
type Sleeve = 'bare'|'short'|'shirt'|'straight'|'wide'|'bell'|'guard'|'rolled'
type Leg = 'rolled'|'wrap'|'boots'|'loose'|'plain'|'shorts'|'skirt'
type Clothes = [
  height:number, build:Build,
  body:[frontX:number,backX:number,shoulder:number,belt:number,hem:number,chestRadius:number,beltRadius:number,hemRadius:number],
  arm:[sleeve:Sleeve,upperX:number,elbowX:number,wristX:number,elbowY:number,wristY:number],
  leg:[style:Leg,thighY:number,kneeY:number,ankleY:number,offset:number,foot:'bare'|'shoe'|'boot'|'sandal'|'slipper'],
  skin:number,
]
export const costumes:Record<number, Clothes>={
  1:[1.74,'athletic',[97,388,95,192,204,32,28,33],['bare',52,41,31,158,216],['rolled',207,320,397,31,'bare'],0xba7950],
  2:[1.79,'regular',[94,390,99,181,354,36,35,58],['shirt',46,33,23,156,218],['boots',347,353,372,36,'boot'],0xc5865e],
  3:[1.74,'lean',[96,389,99,183,389,33,32,62],['wide',52,39,29,158,228],['plain',391,392,399,31,'shoe'],0xe3ad83],
  4:[1.73,'broad',[95,391,89,194,231,45,44,48],['short',37,30,19,153,206],['rolled',235,327,398,31,'slipper'],0xc78865],
  5:[1.78,'lean',[98,390,100,181,315,33,32,54],['bell',51,46,36,156,230],['wrap',318,337,394,30,'boot'],0xeab487],
  6:[1.84,'athletic',[94,390,92,183,238,39,36,48],['guard',39,27,19,156,207],['wrap',236,326,392,31,'shoe'],0xb67850],
  7:[1.80,'regular',[95,391,98,186,379,35,32,63],['shirt',47,34,29,158,222],['wrap',366,380,401,32,'shoe'],0xcf9265],
  8:[1.58,'matron',[94,390,95,165,407,32,31,59],['straight',48,39,34,148,213],['skirt',406,406,416,22,'slipper'],0xe4b18a],
  9:[1.24,'child',[95,390,109,182,270,33,32,48],['wide',50,42,33,166,227],['plain',271,324,398,30,'shoe'],0xebaf80],
  10:[1.85,'athletic',[94,388,94,193,284,40,35,44],['bare',42,32,27,155,210],['plain',285,322,397,31,'shoe'],0xc67d50],
  11:[1.78,'athletic',[94,388,88,187,202,40,38,42],['bare',44,28,19,151,207],['rolled',207,329,400,32,'bare'],0xc6885c],
  12:[1.81,'lean',[96,387,101,170,368,34,31,53],['straight',49,42,36,153,216],['boots',338,353,389,34,'boot'],0xd59b74],
  13:[1.69,'lean',[94,391,102,184,228,36,34,40],['short',46,40,31,159,217],['wrap',232,321,400,29,'shoe'],0xe0b28f],
  14:[1.68,'elder',[94,391,97,187,419,37,33,69],['wide',48,34,37,157,210],['skirt',415,415,418,29,'shoe'],0xb88463],
  15:[1.74,'regular',[96,390,96,185,264,37,33,51],['guard',42,32,26,151,213],['boots',270,346,395,33,'boot'],0xd39061],
  16:[1.82,'regular',[96,390,96,181,215,36,31,37],['short',51,44,34,150,212],['boots',217,321,394,33,'boot'],0xd69973],
  17:[1.77,'athletic',[95,390,100,190,205,33,29,35],['bare',49,41,29,158,219],['rolled',209,320,395,31,'bare'],0xc98354],
  18:[1.62,'woman',[94,390,91,166,394,30,28,57],['bell',50,44,37,150,204],['skirt',394,397,407,22,'shoe'],0xe5ad87],
  19:[1.72,'lean',[96,391,99,193,268,34,32,43],['bare',48,40,35,155,218],['rolled',269,331,397,31,'bare'],0xd79667],
  20:[1.71,'regular',[96,387,98,187,412,34,32,55],['wide',48,40,36,155,219],['skirt',412,413,418,29,'shoe'],0xcc926a],
  21:[1.81,'regular',[95,389,98,188,413,35,34,63],['shirt',42,33,32,160,226],['skirt',411,412,416,34,'slipper'],0xd69d73],
  22:[1.72,'lean',[96,389,102,184,409,33,31,59],['shirt',52,41,38,163,226],['skirt',412,413,418,32,'shoe'],0xcfa47e],
  23:[1.86,'broad',[94,391,95,191,295,41,39,57],['straight',44,30,22,157,211],['boots',295,323,398,32,'shoe'],0xba7b52],
  24:[1.63,'elder',[97,387,94,190,234,36,35,40],['shirt',50,44,39,150,214],['wrap',237,328,389,31,'shoe'],0xa66e4b],
  25:[1.67,'elder',[95,391,93,190,330,42,42,63],['wide',40,31,24,149,210],['plain',337,350,401,31,'sandal'],0xb28260],
  26:[1.67,'woman',[95,388,102,177,421,27,23,57],['bell',54,49,35,152,218],['skirt',419,420,421,22,'shoe'],0xeab991],
  27:[1.80,'athletic',[94,389,93,180,221,34,32,39],['guard',48,41,31,150,216],['boots',222,314,389,33,'boot'],0xbe7950],
  28:[1.69,'elder',[92,390,97,183,416,33,34,61],['wide',45,35,35,155,206],['skirt',414,414,416,30,'shoe'],0xc38b66],
  29:[1.20,'child',[95,390,111,188,271,33,32,49],['bell',52,42,31,172,230],['loose',271,335,399,31,'sandal'],0xe5ab7d],
  30:[1.66,'lean',[96,391,95,186,226,34,33,38],['short',48,37,37,148,205],['shorts',226,283,397,30,'bare'],0xad6944],
  31:[1.80,'athletic',[95,389,91,185,281,39,36,51],['guard',41,30,23,155,211],['loose',281,330,400,35,'shoe'],0xb97650],
  32:[1.82,'athletic',[94,391,92,189,243,43,39,53],['bare',32,26,16,152,201],['wrap',247,322,391,30,'shoe'],0xc68a53],
  33:[1.54,'matron',[94,389,98,182,417,35,37,62],['straight',43,40,49,162,204],['skirt',417,417,420,26,'shoe'],0xca9069],
  34:[1.64,'woman',[94,390,98,170,248,29,27,42],['rolled',49,44,31,160,220],['plain',250,313,393,30,'shoe'],0xe2a47d],
  35:[1.71,'elder',[95,391,95,187,399,34,35,61],['wide',40,32,36,150,212],['plain',400,401,408,31,'shoe'],0xc18a5e],
}

// Millimetres on a one-metre mannequin, before clothing thickness and final scale.
export const anatomy:Record<Build, [head:number,shoulder:number,chest:number,waist:number,hip:number,biceps:number,thigh:number,calf:number]>={
  lean:     [133,107, 91,75, 91,27,51,33],
  regular:  [135,110, 96,81, 96,29,54,35],
  athletic: [133,113,100,78, 96,34,57,37],
  broad:    [135,117,108,95,105,34,59,38],
  elder:    [141,106, 92,83, 94,27,51,33],
  woman:    [135, 96, 83,66, 96,25,52,33],
  matron:   [143,102, 92,82,103,28,56,36],
  child:    [177,106, 92,82, 93,28,53,36],
}
