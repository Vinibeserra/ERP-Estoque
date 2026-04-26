import { Router } from 'express';
import { getSales, getSaleById, createSale, cancelSale } from '../controllers/sale.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getSales);
router.get('/:id', getSaleById);
router.post('/', createSale);
router.patch('/:id/cancel', authorize('ADMIN', 'GERENTE'), cancelSale);

export default router;
