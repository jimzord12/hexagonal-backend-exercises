import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { todoLists, todos } from '../db/schema.js';

export class TodoRepository {
  async create(data: typeof todos.$inferInsert) {
    const [todo] = await db.insert(todos).values(data).returning();
    return todo;
  }

  async findAllByList(todoListId: string, userId: string) {
    return db
      .select({
        id: todos.id,
        todoListId: todos.todoListId,
        title: todos.title,
        desc: todos.desc,
        status: todos.status,
        createdAt: todos.createdAt,
        updatedAt: todos.updatedAt
      })
      .from(todos)
      .innerJoin(todoLists, eq(todoLists.id, todos.todoListId))
      .where(and(eq(todos.todoListId, todoListId), eq(todoLists.userId, userId)));
  }

  async findById(id: string, todoListId: string, userId: string) {
    const [todo] = await db
      .select({
        id: todos.id,
        todoListId: todos.todoListId,
        title: todos.title,
        desc: todos.desc,
        status: todos.status,
        createdAt: todos.createdAt,
        updatedAt: todos.updatedAt
      })
      .from(todos)
      .innerJoin(todoLists, eq(todoLists.id, todos.todoListId))
      .where(and(eq(todos.id, id), eq(todos.todoListId, todoListId), eq(todoLists.userId, userId)));

    return todo;
  }

  async update(id: string, todoListId: string, userId: string, data: Partial<typeof todos.$inferInsert>) {
    const existing = await this.findById(id, todoListId, userId);
    if (!existing) return null;

    const [todo] = await db
      .update(todos)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(todos.id, id), eq(todos.todoListId, todoListId)))
      .returning();

    return todo;
  }

  async delete(id: string, todoListId: string, userId: string) {
    const existing = await this.findById(id, todoListId, userId);
    if (!existing) return null;

    const [todo] = await db.delete(todos).where(and(eq(todos.id, id), eq(todos.todoListId, todoListId))).returning();
    return todo;
  }
}
