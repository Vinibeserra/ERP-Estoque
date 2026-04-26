import { Router } from 'express';
import { getCategories, createCategory, updateCategory } from '../controllers/category.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getCategories);
router.post('/', authorize('ADMIN', 'GERENTE'), createCategory);
router.put('/:id', authorize('ADMIN', 'GERENTE'), updateCategory);

export default router;
