import test from 'node:test';
import assert from 'node:assert/strict';
import { readPrefs, normalizePrefs, PREF_STORAGE, PREVIEW_PRESETS } from './preferences.mjs';
import { previewDocument } from './document.mjs';

test('first visit, corrupt preferences, and blocked storage have safe defaults', () => {
  assert.equal(readPrefs({getItem: () => null}).mode, null);
  assert.deepEqual(readPrefs({getItem: () => '{'}), normalizePrefs(null));
  assert.deepEqual(readPrefs({getItem: () => { throw Error('blocked'); }}), normalizePrefs(null));
});

test('play mode and independent appearance preferences round-trip', () => {
  for (const mode of ['gfn', 'obs']) {
    const data = { mode, ...PREVIEW_PRESETS.Compact, corner: 'top-right', motion: false, badge: false };
    const storage = {getItem(key) { assert.equal(key, PREF_STORAGE); return JSON.stringify(data); }};
    assert.deepEqual(readPrefs(storage), data);
  }
});

test('invalid preferences are rejected or clamped without affecting other fields', () => {
  assert.deepEqual(normalizePrefs({mode:'unknown',size:999,opacity:0,trailMs:NaN,corner:'wrong',badge:false}), {
    mode:null,size:130,opacity:25,trailMs:3000,corner:'left',motion:true,badge:false,
  });
});

test('standalone build embeds all 35 icons and parses as a classic script', () => {
  const html = previewDocument();
  const [, json, script] = html.match(/<script id="catalog" type="application\/json">(.+)<\/script>\s*<script>([\s\S]+)<\/script>/u);
  assert.equal(Object.keys(JSON.parse(json)).length, 35);
  assert.doesNotThrow(() => new Function(script));
});
