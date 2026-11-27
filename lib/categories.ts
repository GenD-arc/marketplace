import {
  Car, Clapperboard, Dumbbell, Gift, Guitar, Hammer, Heart, House, KeyRound,
  Newspaper, Palette, Paperclip, PawPrint, Puzzle, Shirt, Smartphone, Sofa, Sprout,
  type LucideIcon,
} from "lucide-react";

// Facebook Marketplace's category list.
export const CATEGORIES: { name: string; icon: LucideIcon }[] = [
  { name: "Vehicles", icon: Car },
  { name: "Property Rentals", icon: KeyRound },
  { name: "Apparel", icon: Shirt },
  { name: "Classifieds", icon: Newspaper },
  { name: "Electronics", icon: Smartphone },
  { name: "Entertainment", icon: Clapperboard },
  { name: "Family", icon: Heart },
  { name: "Free Stuff", icon: Gift },
  { name: "Garden & Outdoor", icon: Sprout },
  { name: "Hobbies", icon: Palette },
  { name: "Home Goods", icon: Sofa },
  { name: "Home Improvement Supplies", icon: Hammer },
  { name: "Home Sales", icon: House },
  { name: "Musical Instruments", icon: Guitar },
  { name: "Office Supplies", icon: Paperclip },
  { name: "Pet Supplies", icon: PawPrint },
  { name: "Sporting Goods", icon: Dumbbell },
  { name: "Toys & Games", icon: Puzzle },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function categoryIcon(name: string): LucideIcon {
  return CATEGORIES.find((c) => c.name === name)?.icon ?? Gift;
}

export function categoryHref(name: string | null, q?: string) {
  const params = new URLSearchParams();
  if (name) params.set("category", name);
  if (q) params.set("q", q);
  const s = params.toString();
  return s ? `/?${s}` : "/";
}
