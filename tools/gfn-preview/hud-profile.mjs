export const HUD_PROFILE_KEY = 'cs2-overlay-hud-profile-v1';
export const HUD_PROFILE_LIMIT = 3 * 1024 * 1024;
export const HUD_VECTOR_LENGTH = 46 * 18;
export const HUD_SAMPLES_PER_WEAPON = 6;
export const DEFAULT_HUD_CROP = [.76, .72, .20, .13];

export function readHudProfile(text, allowedIds) {
  if (typeof text !== 'string' || text.length > HUD_PROFILE_LIMIT) throw Error('Profile exceeds the 3 MB limit.');
  const data = JSON.parse(text);
  if (data?.format !== 'cs2-overlay-hud' || data.version !== 1) throw Error('Not a supported CS2 HUD profile.');
  const {crop, aspect, samples} = data;
  if (!Array.isArray(crop) || crop.length !== 4 || !crop.every(n => Number.isFinite(n) && n >= 0 && n <= 1)
      || crop[2] < .01 || crop[3] < .01 || crop[0] + crop[2] > 1.000001 || crop[1] + crop[3] > 1.000001) {
    throw Error('HUD crop must fit inside the video.');
  }
  if (!samples || typeof samples !== 'object' || Array.isArray(samples)) throw Error('Missing HUD samples.');
  const refs = new Map();
  for (const [id, vectors] of Object.entries(samples)) {
    if (!allowedIds.has(id) || !Array.isArray(vectors) || vectors.length < 1 || vectors.length > HUD_SAMPLES_PER_WEAPON) {
      throw Error('Profile contains an unknown weapon or an invalid sample count.');
    }
    for (const vector of vectors) {
      if (!Array.isArray(vector) || vector.length !== HUD_VECTOR_LENGTH ||
          !vector.every(n => Number.isFinite(n) && n >= 0 && n <= 1) ||
          Math.abs(Math.hypot(...vector) - 1) > .02) {
        throw Error('Profile contains invalid HUD sample data.');
      }
    }
    refs.set(id, vectors);
  }
  if (aspect !== null && (!Number.isFinite(aspect) || aspect < .25 || aspect > 8)) throw Error('Invalid capture aspect ratio.');
  if (refs.size && aspect === null) throw Error('Missing aspect ratio for HUD samples.');
  return {crop, aspect, refs};
}

export function writeHudProfile(crop, aspect, refs) {
  const samples = Object.fromEntries([...refs].map(([id, vectors]) => [
    id, vectors.map(vector => vector.map(n => Math.round(n * 10000) / 10000)),
  ]));
  return JSON.stringify({format:'cs2-overlay-hud', version:1, crop, aspect, samples});
}

export function compatibleHudAspect(trained, current) {
  return trained === null || (Number.isFinite(current) && current > 0 && Math.abs(current / trained - 1) <= .03);
}
