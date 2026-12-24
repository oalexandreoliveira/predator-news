// A restriction flag always wins over an apparent public search hit.
const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const publicFlags = new Set(['false','0','n','nao','publico','publica']);
const publicLevels = new Set(['0']);
export function hasRestrictedAccess(record) {
  if (!record || typeof record !== 'object') return true;
  const fields = Object.entries(record);
  for (const [key, value] of fields) {
    const name = fold(key).replace(/[^a-z0-9]/g, '');
    if (['nivelsigilo','secrecylevel','grausigilo'].includes(name) && value != null && !publicLevels.has(fold(value))) return true;
    if (['segredojustica','segredodejustica','sigiloso','sigilosa','sigilo','acessorestrito','sealed','confidential'].includes(name) && value != null && !publicFlags.has(fold(value))) return true;
  }
  return false;
}
export function hasPublicDatajudLevel(record) {
  return record?.nivelSigilo != null && publicLevels.has(fold(record.nivelSigilo)) && !hasRestrictedAccess(record);
}
