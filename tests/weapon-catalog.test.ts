import {readdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {weaponLabels, weaponName} from '../src/weapon-catalog.ts';

test('recognizes all 34 firearms and Zeus by their canonical GSI IDs', () => {
  assert.equal(Object.keys(weaponLabels).length, 35);
  for (const id of Object.keys(weaponLabels)) assert.equal(weaponName(id), id);
  assert.equal(weaponLabels.weapon_m4a1, 'M4A4');
  assert.equal(weaponLabels.weapon_sg556, 'SG 553');
});

test('normalizes alternate IDs and ignores utility and unknown IDs', () => {
  assert.equal(weaponName('weapon_m4a4'), 'weapon_m4a1');
  assert.equal(weaponName('weapon_sg553'), 'weapon_sg556');
  for (const id of ['weapon_knife', 'weapon_flashbang', 'weapon_c4', 'constructor', '__proto__', null]) {
    assert.equal(weaponName(id), null);
  }
});

test('ships exactly one SVG for each supported weapon', () => {
  const assets = readdirSync(new URL('../src/weapon-icons/', import.meta.url))
    .filter(name => name.endsWith('.svg')).sort();
  const expected = Object.keys(weaponLabels).map(id => id + '.svg').sort();
  assert.deepEqual(assets, expected);
});
