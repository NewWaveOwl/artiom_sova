const records = import.meta.glob('./projects/*.js', {
  import: 'default',
  eager: true,
});
export const vaults = Object.values(records).sort(
  (a, b) => a.number - b.number,
);
export const biomes = [...new Set(vaults.map((v) => v.biome))];
