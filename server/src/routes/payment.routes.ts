import { Router } from 'express';
import { createPayment } from '../controllers/payment.controller';
import { confirmPayment } from '../controllers/payment.controller';

const router = Router();

router.post('/create', createPayment);
router.post('/confirm', confirmPayment);

export default router;