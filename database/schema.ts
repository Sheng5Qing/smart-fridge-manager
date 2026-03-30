import * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES } from '../constants/categories';

export async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '📦',
      isDefault INTEGER NOT NULL DEFAULT 0,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS food_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      quantity TEXT,
      categoryId INTEGER REFERENCES categories(id),
      expiryDate TEXT NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      statusDate TEXT,
      imageUri TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_food_items_status ON food_items(status);
    CREATE INDEX IF NOT EXISTS idx_food_items_expiry ON food_items(expiryDate);
  `);

  // Seed default categories if empty
  const count = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM categories'
  );
  if (count && count.cnt === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        'INSERT INTO categories (name, icon, isDefault, sortOrder) VALUES (?, ?, 1, ?)',
        [cat.name, cat.icon, cat.sortOrder]
      );
    }
  }

  // Seed default settings if empty
  const settingsCount = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM settings'
  );
  if (settingsCount && settingsCount.cnt === 0) {
    await db.runAsync(
      "INSERT INTO settings (key, value) VALUES ('reminder_days', '7')"
    );
  }
}
