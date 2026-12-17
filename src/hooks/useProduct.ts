import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Product } from '@/types/product';
import { API_URL } from '@/lib/api';
import { normalizeProduct, type ApiProduct } from '@/lib/normalizeProduct';
import { PRODUCTS_QUERY_KEY } from '@/hooks/useProducts';

const FIVE_MINUTES = 5 * 60 * 1000;

class ProductNotFoundError extends Error {
  constructor() {
    super('Producto no encontrado');
    this.name = 'ProductNotFoundError';
  }
}

const fetchProduct = async (id: string): Promise<Product> => {
  const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(id)}`);
  if (res.status === 404) {
    throw new ProductNotFoundError();
  }
  if (!res.ok) {
    throw new Error('No se pudo cargar el producto');
  }
  const data = (await res.json()) as { product: ApiProduct };
  return normalizeProduct(data.product);
};

/**
 * Un producto por id. Si el catálogo ya está en caché (por ejemplo, porque el
 * cliente viene de la tienda), la página se muestra al instante sin pedir nada.
 */
export const useProduct = (id: string | undefined) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id as string),
    enabled: Boolean(id),
    staleTime: FIVE_MINUTES,
    initialData: () =>
      queryClient.getQueryData<Product[]>(PRODUCTS_QUERY_KEY)?.find((p) => p.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(PRODUCTS_QUERY_KEY)?.dataUpdatedAt,
    retry: (failureCount, error) =>
      !(error instanceof ProductNotFoundError) && failureCount < 1,
  });

  return {
    product: query.data ?? null,
    loading: Boolean(id) && query.isLoading,
    notFound: query.error instanceof ProductNotFoundError,
    error:
      query.error && !(query.error instanceof ProductNotFoundError)
        ? query.error.message
        : null,
    refetch: query.refetch,
  };
};