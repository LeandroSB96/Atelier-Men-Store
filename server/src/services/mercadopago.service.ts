import { randomUUID } from 'crypto';

interface PaymentOrderInput {
  id: string;
  customerEmail: string;
  total: number;
  shippingCost: number;
  items: { productName: string; quantity: number; price: number }[];
}

interface MpOrderResponse {
  id: string;
  checkout_url: string;
}

interface MpOrderDetail {
  id: string;
  status: string;
  status_detail?: string;
  external_reference?: string;
  total_amount?: string;
}

export const createMercadoPagoOrder = async (
  order: PaymentOrderInput
): Promise<MpOrderResponse> => {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error('Falta MP_ACCESS_TOKEN en el .env');
  }

  const items = order.items.map((item) => ({
    title: item.productName,
    unit_price: item.price.toFixed(2),
    quantity: item.quantity,
  }));

  if (order.shippingCost > 0) {
    items.push({
      title: 'Envío',
      unit_price: order.shippingCost.toFixed(2),
      quantity: 1,
    });
  }

  const res = await fetch('https://api.mercadopago.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Idempotency-Key': randomUUID(),
    },
    body: JSON.stringify({
      type: 'online',
      processing_mode: 'manual',
      total_amount: order.total.toFixed(2),
      external_reference: order.id,
      payer: { email: order.customerEmail },
      items,
      config: {
        online: {
          success_url: `${process.env.FRONTEND_URL}/checkout/success`,
          failure_url: `${process.env.FRONTEND_URL}/checkout/failure`,
          pending_url: `${process.env.FRONTEND_URL}/checkout/pending`,
          auto_return: 'approved',
        },
      },
    }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error('Error de Mercado Pago:', res.status, errorBody);
    throw new Error('No se pudo crear la order en Mercado Pago');
  }

  return (await res.json()) as MpOrderResponse;
};

export const getMercadoPagoOrder = async (
  mpOrderId: string
): Promise<MpOrderDetail> => {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error('Falta MP_ACCESS_TOKEN en el .env');
  }

  const res = await fetch(`https://api.mercadopago.com/v1/orders/${mpOrderId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error('Error al consultar Mercado Pago:', res.status, errorBody);
    throw new Error('No se pudo consultar la order en Mercado Pago');
  }

  return (await res.json()) as MpOrderDetail;
};