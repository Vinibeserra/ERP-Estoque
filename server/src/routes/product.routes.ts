import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
} from '../controllers/product.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getProducts);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', getProductById);
router.post('/', authorize('ADMIN', 'GERENTE'), upload.single('imagem'), createProduct);
router.put('/:id', authorize('ADMIN', 'GERENTE'), upload.single('imagem'), updateProduct);
router.delete('/:id', authorize('ADMIN'), deleteProduct);

export default router;
