import { Router } from 'express';
import { getSummary, getSalesChart, getCategorySales } from '../controllers/dashboard.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate, authorize('ADMIN', 'GERENTE'));

router.get('/summary', getSummary);
router.get('/sales-chart', getSalesChart);
router.get('/category-sales', getCategorySales);

export default router;
