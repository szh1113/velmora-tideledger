// The invented life of Lake Velmora: twelve species nobody has ever seen,
// three fishing spots, the tackle shop's upgrade tracks and daily contracts.
// Every name here was made up for this game.

export const SPOTS = [
  {
    id: 'reedmere', name: 'Reedmere Shallows', short: 'Reedmere',
    blurb: 'Warm reeds, gentle fish, honest money.',
    sky: ['#ffe3b3', '#ffb37a', '#7ec8c0'], water: ['#3fa7a0', '#1d6f74', '#0d4356'],
    hill: '#2e6b5e', far: '#7fb08a', accent: '#ffd166',
  },
  {
    id: 'glassfen', name: 'Glassfen Mirror', short: 'Glassfen',
    blurb: 'Still black water. Rare things rise at dusk.',
    sky: ['#d9e8ff', '#9db8e8', '#5f7fc0'], water: ['#4a7fb5', '#2b4f86', '#16294d'],
    hill: '#33506e', far: '#6d8cae', accent: '#bfe3ff',
  },
  {
    id: 'nacre', name: 'Nacre Reach', short: 'Nacre Reach',
    blurb: 'Deep pearl current. Big fish, snapped lines.',
    sky: ['#ffe0ec', '#f2a7c3', '#8e6bbf'], water: ['#7a5fa8', '#463a7d', '#221a4a'],
    hill: '#4a3a6e', far: '#8a74b8', accent: '#ffc7dd',
  },
];

// spots: encounter weight at [Reedmere, Glassfen, Nacre Reach]
export const SPECIES = [
  { id: 'tivlet', name: 'Tivlet', rarity: 'common', kg: 0.7, price: 9, spots: [42, 25, 18],
    body: '#f4c95d', belly: '#fff0c2', fin: '#e08a3c', pattern: 'stripes', len: 0.72,
    note: 'A thumb-sized sunbeam with fins.' },
  { id: 'murnik', name: 'Murnik', rarity: 'common', kg: 1.3, price: 10, spots: [34, 28, 16],
    body: '#8fc97f', belly: '#e6f4c8', fin: '#4e8f5a', pattern: 'spots', len: 0.85,
    note: 'Smells faintly of cucumber and rain.' },
  { id: 'velplet', name: 'Velplet', rarity: 'common', kg: 0.9, price: 11, spots: [28, 36, 12],
    body: '#7ec8e3', belly: '#e8f7ff', fin: '#3c7fb8', pattern: 'band', len: 0.78,
    note: 'Its fins ring like tiny bells, briefly.' },
  { id: 'orsh', name: 'Orsh', rarity: 'uncommon', kg: 2.2, price: 17, spots: [17, 20, 24],
    body: '#e07a5f', belly: '#ffe3d3', fin: '#a84a3a', pattern: 'stripes', len: 1.0,
    note: 'Grunts at the hook. Grunts at everything.' },
  { id: 'pelune', name: 'Pelune', rarity: 'uncommon', kg: 1.9, price: 21, spots: [13, 26, 22],
    body: '#c3a6e8', belly: '#f3eaff', fin: '#7a5fb8', pattern: 'moon', len: 0.95,
    note: 'A crescent of silver scales down each flank.' },
  { id: 'dravel', name: 'Dravel', rarity: 'uncommon', kg: 3.5, price: 20, spots: [15, 12, 27],
    body: '#5f8f7a', belly: '#d8ecd8', fin: '#33523f', pattern: 'spots', len: 1.15,
    note: 'Long, patient, and stronger than it looks.' },
  { id: 'kethra', name: 'Kethra', rarity: 'rare', kg: 4.9, price: 36, spots: [6, 12, 18],
    body: '#f2f0e6', belly: '#ffffff', fin: '#c94f4f', pattern: 'crown', len: 1.2,
    note: 'Wears a red crest like a tiny monarch.' },
  { id: 'ulvane', name: 'Ulvane', rarity: 'rare', kg: 4.0, price: 44, spots: [8, 7, 17],
    body: '#3a4a8f', belly: '#a8c8ff', fin: '#ffd166', pattern: 'stars', len: 1.12,
    note: 'Midnight blue, flecked with gold stars.' },
  { id: 'sorrelk', name: 'Sorrelk', rarity: 'rare', kg: 6.4, price: 40, spots: [5, 8, 12],
    body: '#b85c38', belly: '#ffd9b0', fin: '#6e2f1a', pattern: 'stripes', len: 1.32,
    note: 'A copper torpedo from the deep channel.' },
  { id: 'aunth', name: 'Aunth', rarity: 'epic', kg: 8.6, price: 72, spots: [2, 4, 9],
    body: '#2ec4b6', belly: '#d8fff8', fin: '#ff9f1c', pattern: 'band', len: 1.45,
    note: 'Leaps clear of the water just to show off.' },
  { id: 'mirelith', name: 'Mirelith', rarity: 'epic', kg: 7.1, price: 88, spots: [3, 6, 5],
    body: '#e8b4d8', belly: '#fff0fa', fin: '#9b5de5', pattern: 'moon', len: 1.38,
    note: 'Pearl-pink, and older than the dock.' },
  { id: 'vaskor', name: 'Vaskor', rarity: 'legendary', kg: 13.5, price: 175, spots: [0.4, 0.7, 1.1],
    body: '#ffd700', belly: '#fff6c8', fin: '#ff6b35', pattern: 'crown', len: 1.7,
    note: 'The gilded king of Velmora. One per legend.' },
];

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c4ce', mult: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', mult: 0.5 },
  rare:      { label: 'Rare',      color: '#6bb8ff', mult: 0.21 },
  epic:      { label: 'Epic',      color: '#c792ff', mult: 0.07 },
  legendary: { label: 'Legendary', color: '#ffd166', mult: 0.009 },
};

export const WEATHERS = [
  { id: 'clear', name: 'Clear', icon: '☀', bite: 1.0 },
  { id: 'mist', name: 'Mist', icon: '≋', bite: 0.9 },
  { id: 'rain', name: 'Rain', icon: '☂', bite: 0.82 },
  { id: 'wind', name: 'Wind', icon: '➤', bite: 1.18 },
];

export const UPGRADES = {
  rod: {
    name: 'Rod', icon: '🎣',
    tiers: ['Willow switch', 'Cane rod', 'Glasspine rod', 'Velmora master rod'],
    costs: [0, 70, 160, 300],
    blurb: 'Longer casts, bigger fish, faster reels.',
  },
  bait: {
    name: 'Bait', icon: '🪱',
    tiers: ['Breadcrumb', 'Glow grub', 'Honey moth', 'Moonpetal lure'],
    costs: [0, 55, 130, 250],
    blurb: 'Faster bites, rarer visitors.',
  },
  line: {
    name: 'Line', icon: '🧵',
    tiers: ['Twine', 'Braided silk', 'Pearl filament', 'Vaskor-proof cord'],
    costs: [0, 65, 150, 280],
    blurb: 'A higher tension limit before the snap.',
  },
};

export const CONTRACTS = [
  { id: 'ledger', text: 'Earn 140 coins of fish today', kind: 'value', target: 140, reward: 45 },
  { id: 'creel', text: 'Land 6 fish today', kind: 'count', target: 6, reward: 40 },
  { id: 'heavy', text: 'Land a fish over 4 kg', kind: 'heavy', target: 4, reward: 55 },
  { id: 'rare', text: 'Land a rare or better fish', kind: 'rare', target: 1, reward: 60 },
  { id: 'ledger2', text: 'Earn 260 coins of fish today', kind: 'value', target: 260, reward: 80 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
