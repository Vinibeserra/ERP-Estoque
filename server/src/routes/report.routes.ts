import { Router } from 'express';
import {
  getSalesByPeriod,
  getSalesBySeller,
  getSalesByProduct,
  getFinancialSummary,
} from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate, authorize('ADMIN', 'GERENTE'));

router.get('/sales-by-period', getSalesByPeriod);
router.get('/sales-by-seller', getSalesBySeller);
router.get('/sales-by-product', getSalesByProduct);
router.get('/financial', getFinancialSummary);

export default router;
