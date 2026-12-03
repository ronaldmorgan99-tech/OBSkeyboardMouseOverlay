import { readFileSync } from 'node:fs';

export const previewFilename = 'CS2-GeForce-NOW-Always-on-Top.html';
const read = (name, encoding) => readFileSync(new URL(name, import.meta.url), encoding);

export function previewDocument() {
  const { labels } = JSON.parse(read('../../weapon-catalog.json', 'utf8'));
  const catalog = Object.fromEntries(Object.entries(labels).map(([id, label]) => [
    id, { label, src: 'data:image/svg+xml;base64,' + read(`../../src/weapon-icons/${id}.svg`).toString('base64') },
  ]));
  const inline = name => read(name, 'utf8').replace(/^export /gm, '');
  return read('template.html', 'utf8')
    .replace('__CATALOG__', () => JSON.stringify(catalog).replaceAll('<', '\\u003c'))
    .replace('__CORE__', () => inline('core.mjs') + '\n' + inline('preferences.mjs') + '\n' + inline('hud-profile.mjs'));
}
