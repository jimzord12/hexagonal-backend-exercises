import { Router } from 'express';
import { TodoListController } from '../controllers/todo-list.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import todoRoutes from './todo.routes.js';

const router = Router();
const controller = new TodoListController();

router.use(requireAuth);
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', controller.findById);
router.patch('/:id', controller.update);
router.delete('/:id', controller.delete);
router.use('/:todoListId/todos', todoRoutes);

export default router;
