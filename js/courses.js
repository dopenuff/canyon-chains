/* Course list for the start menu. Owner: Claude. */
const HS_REAL_CAVE = Object.assign({}, HS_REAL, HS_CAVE_X, { name: 'Horseshoe Island · cave tee', tip: 'Tee off from a rock inside a cave in the cliff, with the stream pouring past you into the river. Land on the island or re-tee.' });
const HS_FANT_CAVE = Object.assign({}, HS_FANT, HS_CAVE_X, { name: 'Rainbow Island · cave tee', falls: HS_CAVE_X.falls.concat(HS_FANT.falls), tip: 'Tee off from a rock inside a cave in the cliff. Land on the island or re-tee.' });
const COURSES = {
  horseshoe: { name: 'Horseshoe Island · rim tee · par 2', real: HS_REAL, fantasy: TOY },
  horseshoeCave: { name: 'Horseshoe Island · cave tee · par 2', real: HS_REAL_CAVE, fantasy: HS_FANT_CAVE },
  rainbow: { name: 'Rainbow Island · par 2', fantasy: HS_FANT },
  steps: { name: 'Waterfall Steps · par 3', real: WS_REAL, fantasy: WS_FANT },
  cascade: { name: 'Cascade Falls · par 5', real: HOLES[0] }
};
