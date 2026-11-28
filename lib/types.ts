// Public listing fields. seller_email is never sent to the browser.
export type Listing = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
  status: "available" | "sold";
  sold_at: string | null;
};

export const LISTING_COLUMNS =
  "id, title, description, price, category, image_url, location, created_at, updated_at, status, sold_at";
