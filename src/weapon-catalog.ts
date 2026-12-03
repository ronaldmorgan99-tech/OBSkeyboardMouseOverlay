import catalog from '../weapon-catalog.json' with { type: 'json' };

export const weaponLabels = catalog.labels;
export type WeaponName = keyof typeof weaponLabels;

export function weaponName(value: unknown): WeaponName | null {
  if (typeof value !== 'string') return null;
  const aliases: Readonly<Record<string, string>> = catalog.aliases;
  const id = Object.hasOwn(aliases, value) ? aliases[value] : value;
  return Object.hasOwn(weaponLabels, id) ? id as WeaponName : null;
}
