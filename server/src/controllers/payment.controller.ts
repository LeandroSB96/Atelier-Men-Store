import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { createMercadoPagoOrder, getMercadoPagoOrder } from '../services/mercadopago.service';

export const createPayment = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({ error: 'Falta orderId' });
        }

        // Buscar orden con sus items 
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { items: true },
        });

        if (!order) {
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        // Validaciones 
        if (order.paymentMethod !== 'mercadopago') {
            return res.status(400).json({
                error: 'La orden no se paga con Mercado Pago'
            });
        }

        if (order.paymentStatus !== 'PENDING' || order.mpOrderId) {
            return res.status(400).json({
                error: 'La orden ya tiene un pago iniciado'
            });
        }

        // Crear orden en Mercado Pago 
        const mpOrder = await createMercadoPagoOrder({
            id: order.id,
            customerEmail: order.customerEmail,
            total: Number(order.total),
            shippingCost: Number(order.shippingCost),
            items: order.items.map((item) => ({
                productName: item.productName,
                quantity: item.quantity,
                price: Number(item.price),
            })),
        });

        // Guardar el ID de Mercado Pago
        await prisma.order.update({
            where: { id: order.id },
            data: {
                mpOrderId: mpOrder.id
            }
        });

        res.json({ checkoutUrl: mpOrder.checkout_url });

    } catch (error) {
        console.error('Error al crear el pago:', error);
        res.status(500).json({ error: 'Error al iniciar el pago' });
    }
};

export const confirmPayment = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({ error: 'Falta orderId' });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { items: true },
        });

        if (!order) {
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        if (!order.mpOrderId) {
            return res.status(400).json({ error: 'La orden no tiene un pago iniciado' });
        }

        // Si ya está aprobada, no hace falta volver a consultar
        if (order.paymentStatus === 'APPROVED') {
            return res.json({ paymentStatus: order.paymentStatus, status: order.status });
        }

        const mpOrder = await getMercadoPagoOrder(order.mpOrderId);
        console.log('Estado en Mercado Pago:', mpOrder.status, mpOrder.status_detail);

        if (mpOrder.external_reference !== order.id) {
            return res
                .status(400)
                .json({ error: 'La order de Mercado Pago no corresponde a este pedido' });
        }

        if (mpOrder.status === 'processed') {
            await prisma.$transaction(async (tx) => {
                const claimed = await tx.order.updateMany({
                    where: { id: order.id, stockDeducted: false },
                    data: { stockDeducted: true, paymentStatus: 'APPROVED', status: 'PROCESSING' },
                });

                if (claimed.count === 1) {
                    for (const item of order.items) {
                        await tx.product.updateMany({
                            where: { id: item.productId },
                            data: { stock: { decrement: item.quantity } },
                        });
                    }
                }
            });
        }

        // Fallo definitivo: Mercado Pago ya no espera más intentos
        if (mpOrder.status === 'failed' || mpOrder.status === 'canceled') {
            await prisma.order.updateMany({
                where: { id: order.id, paymentStatus: 'PENDING' },
                data: { paymentStatus: 'REJECTED', status: 'CANCELLED' },
            });
        }

        const updated = await prisma.order.findUnique({ where: { id: order.id } });

        res.json({ paymentStatus: updated?.paymentStatus, status: updated?.status });
    } catch (error) {
        console.error('Error al confirmar el pago:', error);
        res.status(500).json({ error: 'Error al confirmar el pago' });
    }
};