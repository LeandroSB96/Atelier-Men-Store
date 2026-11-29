import { Router } from 'express';
import { createOrder, getAllOrders, updateOrderStatus } from '../controllers/order.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/', createOrder);
router.get('/', authenticate, getAllOrders);
router.patch('/:id/status', authenticate, updateOrderStatus);

export default router;