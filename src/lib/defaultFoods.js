export const DEFAULT_FOOD_OPTIONS = [
  ['Nasi Goreng', 'Berat'],
  ['Mie Ayam', 'Berkuah'],
  ['Sate Ayam', 'Bakar'],
  ['Gado-gado', 'Sayur'],
  ['Soto Ayam', 'Berkuah'],
]

export function createDefaultFoodRecords(sessionId, createdAt, createId) {
  return DEFAULT_FOOD_OPTIONS.map(([name, category]) => ({
    id: createId(),
    sessionId,
    name,
    category,
    note: '',
    isActive: true,
    weight: 1,
    createdAt,
  }))
}
