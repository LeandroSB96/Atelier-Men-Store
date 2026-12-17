import type { Product } from '@/types/product';

interface ApiImage {
  url: string;
}
interface ApiColor {
  name: string;
  hex: string;
  imageUrl?: string | null;
}
interface ApiSize {
  size: string;
}

/** Forma del producto tal como lo devuelve la API (Prisma serializa Decimal como texto). */
export interface ApiProduct {
  id: string;
  slug?: string;
  name: string;
  price?: string | number | null;
  originalPrice?: string | number | null;
  description?: string;
  category?: string;
  stock?: number | string | null;
  images?: ApiImage[];
  colors?: ApiColor[];
  sizes?: ApiSize[];
  isNew?: boolean;
  isFeatured?: boolean;
  isOnSale?: boolean;
}

/** Convierte el producto de la API al formato plano que usa el frontend. */
export const normalizeProduct = (p: ApiProduct): Product => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  price: Number(p.price ?? 0),
  originalPrice: p.originalPrice != null ? Number(p.originalPrice) : undefined,
  description: p.description ?? '',
  category: p.category ?? '',
  images: (p.images ?? []).map((img) => img.url),
  colors: (p.colors ?? []).map((c) => ({
    name: c.name,
    hex: c.hex,
    image: c.imageUrl ?? undefined,
  })),
  sizes: (p.sizes ?? []).map((s) => s.size),
  stock: Number(p.stock ?? 0),
  isNew: Boolean(p.isNew),
  isFeatured: Boolean(p.isFeatured),
  isOnSale: Boolean(p.isOnSale),
});