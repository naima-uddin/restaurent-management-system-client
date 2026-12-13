/** Visual helpers: a fitting emoji + gradient tile for menu items that have no photo. */

const NAME_EMOJI: [RegExp, string][] = [
  [/wing|chicken/i, '🍗'],
  [/spring roll|roll/i, '🥟'],
  [/soup|tom yum/i, '🍲'],
  [/biryani|rice|pulao/i, '🍛'],
  [/steak|beef(?! burger)/i, '🥩'],
  [/fish|prawn|shrimp/i, '🐟'],
  [/burger/i, '🍔'],
  [/pizza/i, '🍕'],
  [/fries|chips/i, '🍟'],
  [/kebab|grill|bbq|platter/i, '🍢'],
  [/brownie|cake|chocolate/i, '🍫'],
  [/ice cream|sundae/i, '🍨'],
  [/lassi|shake|smoothie/i, '🥤'],
  [/lime|soda|lemon|juice/i, '🍋'],
  [/coffee|latte|espresso/i, '☕'],
  [/tea/i, '🍵'],
  [/salad/i, '🥗'],
  [/pasta|noodle/i, '🍝'],
  [/sandwich/i, '🥪'],
  [/water/i, '💧'],
];

const CATEGORY: Record<string, { emoji: string; tile: string }> = {
  starters: { emoji: '🥟', tile: 'from-amber-100 to-orange-200' },
  soups: { emoji: '🍲', tile: 'from-red-100 to-orange-200' },
  'main course': { emoji: '🍛', tile: 'from-orange-100 to-amber-200' },
  'fast food': { emoji: '🍔', tile: 'from-yellow-100 to-amber-200' },
  bbq: { emoji: '🔥', tile: 'from-rose-100 to-red-200' },
  desserts: { emoji: '🍰', tile: 'from-pink-100 to-fuchsia-200' },
  drinks: { emoji: '🥤', tile: 'from-sky-100 to-cyan-200' },
};

export function foodEmoji(name: string, category?: string) {
  for (const [re, e] of NAME_EMOJI) if (re.test(name)) return e;
  return CATEGORY[(category ?? '').toLowerCase()]?.emoji ?? '🍽️';
}

export function foodTile(category?: string) {
  return CATEGORY[(category ?? '').toLowerCase()]?.tile ?? 'from-slate-100 to-slate-200';
}

export function categoryEmoji(category: string) {
  if (category === 'All') return '✨';
  return CATEGORY[category.toLowerCase()]?.emoji ?? '🍽️';
}
