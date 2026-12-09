import { BedDouble, Landmark, MapPin, Mountain, Music, ShoppingBag, ShoppingCart, TreePine, Umbrella, Utensils, Waves, type LucideIcon } from "lucide-react";

const rules: [RegExp, LucideIcon][] = [
  [/plage|beach/i, Umbrella],
  [/randonn|hik|mont|mountain/i, Mountain],
  [/chute|cascade|lac|waterfall|lake/i, Waves],
  [/nature|parc|park|for[eê]t|forest|jardin/i, TreePine],
  [/march[eé]|market/i, ShoppingCart],
  [/shop|boutique|commerce/i, ShoppingBag],
  [/restau|food|gastro|caf[eé]/i, Utensils],
  [/h[oôé]tel|h[eé]berg|lodg|accommodation/i, BedDouble],
  [/nuit|night|bar\b|club|musi/i, Music],
  [/cultur|patrimoine|heritage|mus[eé]e|museum|monument|histor|relig/i, Landmark],
];

export function CategoryIcon({ category, size = 20 }: { category: string; size?: number }) {
  const Icon = rules.find(([pattern]) => pattern.test(category))?.[1] ?? MapPin;
  return <Icon className="places-category-icon" size={size} aria-hidden="true" />;
}
