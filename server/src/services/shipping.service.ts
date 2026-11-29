const FREE_SHIPPING_THRESHOLD = 80000;
const FLAT_SHIPPING_COST = 5000;

export const calculateShippingCost = (subtotal: number): number => {
  if (subtotal > FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return FLAT_SHIPPING_COST;
};

