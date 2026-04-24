import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new UserController();

router.post('/', controller.create);
router.get('/', requireAuth, controller.findAll);
router.get('/:id', requireAuth, controller.findById);
router.patch('/:id', requireAuth, controller.update);
router.delete('/:id', requireAuth, controller.delete);

export default router;
