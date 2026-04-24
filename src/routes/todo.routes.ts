import { Router } from 'express';
import { TodoController } from '../controllers/todo.controller.js';

const router = Router({ mergeParams: true });
const controller = new TodoController();

router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', controller.findById);
router.patch('/:id', controller.update);
router.delete('/:id', controller.delete);

export default router;
