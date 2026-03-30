import * as SQLite from 'expo-sqlite';

export interface FoodItem {
  id: number;
  name: string;
  quantity: string | null;
  categoryId: number;
  expiryDate: string;
  note: string | null;
  status: 'active' | 'consumed' | 'discarded';
  statusDate: string | null;
  imageUri: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FoodItemWithCategory extends FoodItem {
  categoryName: string;
  categoryIcon: string;
  daysLeft: number;
}

export interface NewFoodItem {
  name: string;
  quantity?: string;
  categoryId: number;
  expiryDate: string;
  note?: string;
  imageUri?: string;
}

const SELECT_WITH_CATEGORY = `
  SELECT f.*,
    c.name as categoryName,
    c.icon as categoryIcon,
    CAST(julianday(f.expiryDate) - julianday('now', 'localtime') AS INTEGER) as daysLeft
  FROM food_items f
  LEFT JOIN categories c ON f.categoryId = c.id
`;

export async function getActiveFoodItems(
  db: SQLite.SQLiteDatabase,
  search?: string,
  categoryId?: number
): Promise<FoodItemWithCategory[]> {
  let query = `${SELECT_WITH_CATEGORY} WHERE f.status = 'active'`;
  const params: any[] = [];

  if (search) {
    query += ' AND f.name LIKE ?';
    params.push(`%${search}%`);
  }
  if (categoryId) {
    query += ' AND f.categoryId = ?';
    params.push(categoryId);
  }
  query += ' ORDER BY daysLeft ASC';

  return db.getAllAsync<FoodItemWithCategory>(query, params);
}

export async function getFoodItemById(
  db: SQLite.SQLiteDatabase,
  id: number
): Promise<FoodItemWithCategory | null> {
  return db.getFirstAsync<FoodItemWithCategory>(
    `${SELECT_WITH_CATEGORY} WHERE f.id = ?`,
    [id]
  );
}

export async function getExpiringItems(
  db: SQLite.SQLiteDatabase,
  reminderDays: number
): Promise<FoodItemWithCategory[]> {
  return db.getAllAsync<FoodItemWithCategory>(
    `${SELECT_WITH_CATEGORY}
     WHERE f.status = 'active'
       AND CAST(julianday(f.expiryDate) - julianday('now', 'localtime') AS INTEGER) <= ?
     ORDER BY daysLeft ASC`,
    [reminderDays]
  );
}

export async function addFoodItem(
  db: SQLite.SQLiteDatabase,
  item: NewFoodItem
): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO food_items (name, quantity, categoryId, expiryDate, note, imageUri)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [item.name, item.quantity ?? null, item.categoryId, item.expiryDate, item.note ?? null, item.imageUri ?? null]
  );
  return result.lastInsertRowId;
}

export async function updateFoodItem(
  db: SQLite.SQLiteDatabase,
  id: number,
  item: Partial<NewFoodItem>
): Promise<void> {
  const fields: string[] = [];
  const values: any[] = [];

  if (item.name !== undefined) { fields.push('name = ?'); values.push(item.name); }
  if (item.quantity !== undefined) { fields.push('quantity = ?'); values.push(item.quantity); }
  if (item.categoryId !== undefined) { fields.push('categoryId = ?'); values.push(item.categoryId); }
  if (item.expiryDate !== undefined) { fields.push('expiryDate = ?'); values.push(item.expiryDate); }
  if (item.note !== undefined) { fields.push('note = ?'); values.push(item.note); }

  fields.push("updatedAt = datetime('now')");
  values.push(id);

  await db.runAsync(
    `UPDATE food_items SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function updateFoodItemStatus(
  db: SQLite.SQLiteDatabase,
  id: number,
  status: 'consumed' | 'discarded'
): Promise<void> {
  await db.runAsync(
    "UPDATE food_items SET status = ?, statusDate = date('now', 'localtime'), updatedAt = datetime('now') WHERE id = ?",
    [status, id]
  );
}

export async function deleteFoodItem(db: SQLite.SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM food_items WHERE id = ?', [id]);
}

export async function getStats(db: SQLite.SQLiteDatabase): Promise<{
  total: number;
  expiringSoon: number;
  expired: number;
}> {
  const reminderDays = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'reminder_days'"
  );
  const days = parseInt(reminderDays?.value ?? '7', 10);

  const total = await db.getFirstAsync<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM food_items WHERE status = 'active'"
  );
  const expiringSoon = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM food_items
     WHERE status = 'active'
       AND CAST(julianday(expiryDate) - julianday('now', 'localtime') AS INTEGER) BETWEEN 0 AND ?`,
    [days]
  );
  const expired = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM food_items
     WHERE status = 'active'
       AND julianday(expiryDate) < julianday('now', 'localtime')`
  );

  return {
    total: total?.cnt ?? 0,
    expiringSoon: expiringSoon?.cnt ?? 0,
    expired: expired?.cnt ?? 0,
  };
}

export async function getMonthlyWasteStats(
  db: SQLite.SQLiteDatabase
): Promise<{ month: string; count: number }[]> {
  return db.getAllAsync<{ month: string; count: number }>(
    `SELECT strftime('%Y-%m', statusDate) as month, COUNT(*) as count
     FROM food_items
     WHERE status IN ('consumed', 'discarded')
       AND statusDate IS NOT NULL
       AND statusDate >= date('now', '-12 months')
     GROUP BY month
     ORDER BY month ASC`
  );
}

export async function getCategoryDistribution(
  db: SQLite.SQLiteDatabase
): Promise<{ name: string; icon: string; count: number }[]> {
  return db.getAllAsync(
    `SELECT c.name, c.icon, COUNT(f.id) as count
     FROM food_items f
     JOIN categories c ON f.categoryId = c.id
     WHERE f.status = 'active'
     GROUP BY f.categoryId
     ORDER BY count DESC`
  );
}
