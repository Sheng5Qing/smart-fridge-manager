import * as SQLite from 'expo-sqlite';

export interface Category {
  id: number;
  name: string;
  icon: string;
  isDefault: number;
  sortOrder: number;
}

export async function getAllCategories(db: SQLite.SQLiteDatabase): Promise<Category[]> {
  return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY sortOrder');
}

export async function addCategory(
  db: SQLite.SQLiteDatabase,
  name: string,
  icon: string
): Promise<number> {
  const maxOrder = await db.getFirstAsync<{ max: number }>(
    'SELECT COALESCE(MAX(sortOrder), 0) as max FROM categories'
  );
  const result = await db.runAsync(
    'INSERT INTO categories (name, icon, isDefault, sortOrder) VALUES (?, ?, 0, ?)',
    [name, icon, (maxOrder?.max ?? 0) + 1]
  );
  return result.lastInsertRowId;
}

export async function updateCategory(
  db: SQLite.SQLiteDatabase,
  id: number,
  name: string,
  icon: string
): Promise<void> {
  await db.runAsync('UPDATE categories SET name = ?, icon = ? WHERE id = ?', [name, icon, id]);
}

export async function deleteCategory(db: SQLite.SQLiteDatabase, id: number): Promise<void> {
  const other = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM categories WHERE name = '其他'"
  );
  if (other) {
    await db.runAsync('UPDATE food_items SET categoryId = ? WHERE categoryId = ?', [other.id, id]);
  }
  await db.runAsync('DELETE FROM categories WHERE id = ? AND isDefault = 0', [id]);
}
