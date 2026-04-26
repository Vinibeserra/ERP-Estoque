import { Router } from 'express';
import { getUsers, createUser, updateUser, toggleUserActive, resetPassword } from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.patch('/:id/active', toggleUserActive);
router.patch('/:id/reset-password', resetPassword);

export default router;
