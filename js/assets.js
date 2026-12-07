// The optional single-file edition injects its encoded assets at build time.
const standaloneAssets = typeof __RAJAGALA_STANDALONE__ === 'undefined' ? null : __RAJAGALA_STANDALONE__;
export const standalone = Boolean(standaloneAssets);
export function assetURL(file) {
  return standaloneAssets?.[file] || './assets/' + file;
}
