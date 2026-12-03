export const PREF_STORAGE = 'cs2-overlay-preview-v1';
export const PREVIEW_PRESETS = {
  Compact: { size: 85, opacity: 85, corner: 'left', trailMs: 1500, motion: true, badge: true },
  Stream: { size: 120, opacity: 100, corner: 'left', trailMs: 3000, motion: true, badge: true },
};

export function normalizePrefs(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const clamp = (value, min, max, fallback) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  return {
    mode: ['gfn', 'obs'].includes(p.mode) ? p.mode : null,
    size: clamp(p.size, 70, 130, 100),
    opacity: clamp(p.opacity, 25, 100, 100),
    corner: ['left', 'right', 'top-left', 'top-right'].includes(p.corner) ? p.corner : 'left',
    trailMs: clamp(p.trailMs, 500, 4000, 3000),
    motion: p.motion !== false,
    badge: p.badge !== false,
  };
}

export function readPrefs(storage) {
  try { return normalizePrefs(JSON.parse(storage.getItem(PREF_STORAGE))); }
  catch { return normalizePrefs(null); }
}
