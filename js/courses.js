/* Course list for the start menu. Owner: Claude. */
const HS_REAL_CAVE = Object.assign({}, HS_REAL, HS_CAVE_X, { name: 'Horseshoe Island · cave tee', tip: 'Tee off from a rock inside a cave in the cliff, with the stream pouring past you into the river. Land on the island or re-tee.' });
const HS_FANT_CAVE = Object.assign({}, HS_FANT, HS_CAVE_X, { name: 'Rainbow Island · cave tee', falls: HS_CAVE_X.falls.concat(HS_FANT.falls), tip: 'Tee off from a rock inside a cave in the cliff. Land on the island or re-tee.' });
/* Par from the PDGA par guidelines, Gold level (pdga.com/node/23176): a drive reaches about 400 ft, a fairway
   throw 330 ft, and par = throws to get within close range (225 ft) + 2. Gold par 3 = up to 585 ft effective length,
   par 4 = 586-1010, par 5 = 1011-1395. Effective length adds 3x the climb to the basket. */
for (const h of [HS_REAL, HS_FANT, TOY, HS_REAL_CAVE, HS_FANT_CAVE]) h.par = 3; // 700-760 ft, steeply downhill: one big drive to the island, then putt
for (const h of [WS_REAL, WS_FANT]) h.par = 4;                                // 623 ft + 3 x 50 ft climb = about 775 ft effective
const COURSES = {
  forest: { name: 'Forest Falls · par 5', real: FOREST_FALLS },
  snow: { name: 'Frostpine Bowl · par 4 · snow', real: FROSTPINE },
  desert: { name: 'Hoodoo Gap · par 3 · desert', real: HOODOO_GAP },
  glide: { name: 'Countryside Glide · NEW TEST · par 4', real: COUNTRYSIDE_GLIDE },
  farm: { name: 'Sunflower Farm · par 4 · shortcut', real: SUNFLOWER_FARM },
  valley: { name: 'Horseshoe Valley · par 3', real: HV_SIZED },
  horseshoe: { name: 'Horseshoe Island · rim tee · par 3', real: HS_REAL, fantasy: TOY },
  horseshoeCave: { name: 'Horseshoe Island · cave tee · par 3', real: HS_REAL_CAVE, fantasy: HS_FANT_CAVE },
  rainbow: { name: 'Rainbow Island · par 3', fantasy: HS_FANT },
  steps: { name: 'Waterfall Steps · par 4', real: WS_REAL_S, fantasy: WS_FANT_S },
};
