import express from 'express';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import todoListRoutes from './routes/todo-list.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

export const app = express();

app.use(express.json());

app.get('/health', (_req, res) => res.status(200).json({ ok: true }));
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/todo-lists', todoListRoutes);
app.use(errorHandler);
