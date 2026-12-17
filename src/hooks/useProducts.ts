import { useQuery } from '@tanstack/react-query';
import type { Product } from '@/types/product';
import { API_URL } from '@/lib/api';
import { normalizeProduct, type ApiProduct } from '@/lib/normalizeProduct';

export const PRODUCTS_QUERY_KEY = ['products'] as const;

const FIVE_MINUTES = 5 * 60 * 1000;
const NO_PRODUCTS: Product[] = [];

const fetchProducts = async (): Promise<Product[]> => {
  const res = await fetch(`${API_URL}/api/products`);
  if (!res.ok) {
    throw new Error('No se pudieron cargar los productos');
  }
  const data = (await res.json()) as { products?: ApiProduct[] };
  return (data.products ?? []).map(normalizeProduct);
};

/**
 * Catálogo completo. React Query lo guarda en caché y lo comparte entre todas
 * las pantallas: se pide una sola vez y la navegación posterior es instantánea.
 */
export const useProducts = () => {
  const query = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: fetchProducts,
    staleTime: FIVE_MINUTES,
    retry: 1,
  });

  return {
    products: query.data ?? NO_PRODUCTS,
    loading: query.isLoading,
    error: query.data ? null : (query.error?.message ?? null),
    refetch: query.refetch,
  };
};