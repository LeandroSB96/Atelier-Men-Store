import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { calculateShippingCost } from '../services/shipping.service';

interface OrderItemInput {
  productId?: string;
  productSlug?: string;
  quantity: number;
  size: string;
  color: string;
}

export const createOrder = async (req: Request, res: Response) => {
  try {
    const {
      customerName,
      customerEmail,
      paymentMethod,
      shippingStreet,
      shippingCity,
      shippingZipCode,
      items,
    } = req.body;

    if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    // Los carritos persistidos pueden conservar IDs de una versión anterior del catálogo.
    const orderItems = items as OrderItemInput[];
    const productIds = orderItems
      .map((item) => item.productId)
      .filter((id): id is string => typeof id === 'string');
    const productSlugs = orderItems
      .map((item) => item.productSlug)
      .filter((slug): slug is string => typeof slug === 'string');

    // Buscar por ID actual y, como alternativa, por el slug estable del producto.
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { id: { in: productIds } },
          { slug: { in: productSlugs } },
        ],
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const productsBySlug = new Map(products.map((p) => [p.slug, p]));
    const verifiedItems = [];

    for (const item of orderItems) {
      const product =
        (item.productId ? productMap.get(item.productId) : undefined) ??
        (item.productSlug ? productsBySlug.get(item.productSlug) : undefined);
      if (!product) {
        return res.status(400).json({ error: 'Producto no encontrado' });
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({ error: 'Cantidad inválida' });
      }
      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        price: Number(product.price),
      });
    }

    // 4. Calcular el total con precios reales
    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const shippingCost = calculateShippingCost(subtotal);

    const total = subtotal + shippingCost;


    const order = await prisma.order.create({
      data: {
        customerName,
        customerEmail,
        paymentMethod,
        shippingStreet,
        shippingCity,
        shippingZipCode,
        total,
        shippingCost,
        items: { create: verifiedItems },
      },
      include: { items: true },
    });

    res.status(201).json({ order });
  } catch (error) {
    console.error('Error al crear orden:', error);
    res.status(500).json({ error: 'Error al crear la orden' });
  }
};

export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({ orders });
  } catch (error) {
    console.error('Error al obtener órdenes:', error);
    res.status(500).json({ error: 'Error al obtener las órdenes' });
  }
};

const VALID_STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: { items: true },
    });

    res.json({ order });
  } catch (error) {
    console.error('Error al actualizar orden:', error);
    res.status(500).json({ error: 'Error al actualizar la orden' });
  }
};