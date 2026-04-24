import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';

const router = Router();
const controller = new AuthController();

router.post('/sign-up', controller.signUp);
router.post('/sign-in', controller.signIn);

export default router;
