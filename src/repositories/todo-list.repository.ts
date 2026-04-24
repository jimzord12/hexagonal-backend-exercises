import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { todoLists } from '../db/schema.js';

export class TodoListRepository {
  async create(data: typeof todoLists.$inferInsert) {
    const [todoList] = await db.insert(todoLists).values(data).returning();
    return todoList;
  }

  async findAllByUser(userId: string) {
    return db.select().from(todoLists).where(eq(todoLists.userId, userId));
  }

  async findByIdForUser(id: string, userId: string) {
    const [todoList] = await db.select().from(todoLists).where(and(eq(todoLists.id, id), eq(todoLists.userId, userId)));
    return todoList;
  }

  async update(id: string, userId: string, data: Partial<typeof todoLists.$inferInsert>) {
    const [todoList] = await db.update(todoLists).set({ ...data, updatedAt: new Date() }).where(and(eq(todoLists.id, id), eq(todoLists.userId, userId))).returning();
    return todoList;
  }

  async delete(id: string, userId: string) {
    const [todoList] = await db.delete(todoLists).where(and(eq(todoLists.id, id), eq(todoLists.userId, userId))).returning();
    return todoList;
  }
}
