# Smart Fridge Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chinese-language Android app for managing fridge inventory with manual entry, OCR scanning, expiry reminders, and statistics.

**Architecture:** Expo + React Native with file-based routing (expo-router). SQLite for local persistence. Google ML Kit for OCR. All logic runs on-device — no backend server.

**Tech Stack:** Expo SDK 52+, TypeScript, expo-sqlite, expo-router, react-native-chart-kit, @react-native-ml-kit/text-recognition, expo-notifications, expo-camera, expo-image-picker

---

## File Structure

```
smart-fridge-manager/
├── app/
│   ├── _layout.tsx                 # Root stack layout
│   ├── (tabs)/
│   │   ├── _layout.tsx             # Bottom tab navigator
│   │   ├── index.tsx               # Home dashboard
│   │   ├── inventory.tsx           # Inventory list
│   │   ├── stats.tsx               # Statistics charts
│   │   └── settings.tsx            # Settings page
│   ├── add-item.tsx                # Add/edit item form (modal)
│   ├── scan.tsx                    # Camera + OCR flow
│   └── item/[id].tsx               # Item detail page
├── components/
│   ├── StatCard.tsx                # Dashboard stat card
│   ├── FoodItemRow.tsx             # List row for a food item
│   ├── CategoryPicker.tsx          # Category selection chips
│   ├── CategoryFilterBar.tsx       # Horizontal filter bar
│   ├── EmptyState.tsx              # Empty state placeholder
│   └── FAB.tsx                     # Floating action button with menu
├── database/
│   ├── provider.tsx                # React context for DB instance
│   ├── schema.ts                   # CREATE TABLE statements + seed data
│   ├── foodItems.ts                # FoodItem CRUD queries
│   ├── categories.ts               # Category CRUD queries
│   └── settings.ts                 # Settings KV queries
├── utils/
│   ├── dateHelpers.ts              # daysLeft, formatDate, isExpired
│   ├── ocrParser.ts                # Parse OCR text → food item fields
│   └── notifications.ts            # Schedule/cancel local notifications
├── constants/
│   ├── colors.ts                   # Theme color palette
│   └── categories.ts               # Default category seed data
├── __tests__/
│   ├── dateHelpers.test.ts         # Unit tests for date utils
│   └── ocrParser.test.ts           # Unit tests for OCR parser
└── assets/                         # App icon, splash screen
```

---

### Task 1: Project Scaffolding + Dependencies

**Files:**
- Create: entire project via `create-expo-app`
- Modify: `package.json` (dependencies)
- Create: `constants/colors.ts`
- Create: `constants/categories.ts`

- [ ] **Step 1: Create Expo project**

```bash
cd D:/Sheng/AI/Claude
npx create-expo-app@latest smart-fridge-manager --template blank-typescript
cd smart-fridge-manager
```

- [ ] **Step 2: Install core dependencies**

```bash
npx expo install expo-sqlite expo-router expo-camera expo-image-picker expo-notifications expo-status-bar react-native-safe-area-context react-native-screens react-native-gesture-handler react-native-reanimated
```

- [ ] **Step 3: Install chart and OCR libraries**

```bash
npx expo install react-native-chart-kit react-native-svg
npm install @react-native-ml-kit/text-recognition
```

- [ ] **Step 4: Install dev + UI dependencies**

```bash
npm install @expo/vector-icons
npx expo install expo-font
```

- [ ] **Step 5: Configure expo-router in app.json**

Replace the contents of `app.json`:

```json
{
  "expo": {
    "name": "智能冰箱管家",
    "slug": "smart-fridge-manager",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "scheme": "smart-fridge",
    "userInterfaceStyle": "light",
    "newArchEnabled": true,
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#1976d2"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#1976d2"
      },
      "package": "com.smartfridge.manager",
      "permissions": ["CAMERA", "READ_EXTERNAL_STORAGE", "NOTIFICATIONS"]
    },
    "plugins": [
      "expo-router",
      [
        "expo-camera",
        { "cameraPermission": "需要使用相机拍照识别食材" }
      ],
      [
        "expo-image-picker",
        { "photosPermission": "需要访问相册选择食材图片" }
      ],
      [
        "expo-notifications",
        { "icon": "./assets/notification-icon.png", "color": "#1976d2" }
      ]
    ]
  }
}
```

- [ ] **Step 6: Create constants/colors.ts**

```typescript
export const Colors = {
  primary: '#1976d2',
  primaryLight: '#42a5f5',
  primaryDark: '#1565c0',
  background: '#f5f5f5',
  card: '#ffffff',
  text: '#1a1a2e',
  textSecondary: '#9e9e9e',
  border: '#e0e0e0',
  success: '#4caf50',
  warning: '#ff8f00',
  danger: '#d32f2f',
  dangerLight: '#ffebee',
  warningLight: '#fff3e0',
  successLight: '#e8f5e9',
};
```

- [ ] **Step 7: Create constants/categories.ts**

```typescript
export interface DefaultCategory {
  name: string;
  icon: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: '蔬果', icon: '🥬', sortOrder: 1 },
  { name: '乳制品', icon: '🥛', sortOrder: 2 },
  { name: '肉类', icon: '🥩', sortOrder: 3 },
  { name: '零食', icon: '🍪', sortOrder: 4 },
  { name: '饮品', icon: '🥤', sortOrder: 5 },
  { name: '调味料', icon: '🧂', sortOrder: 6 },
  { name: '主食', icon: '🍚', sortOrder: 7 },
  { name: '冷冻食品', icon: '🧊', sortOrder: 8 },
  { name: '其他', icon: '📦', sortOrder: 9 },
];
```

- [ ] **Step 8: Initialize git and commit**

```bash
git init
git add -A
git commit -m "feat: init expo project with dependencies and constants"
```

---

### Task 2: Database Layer

**Files:**
- Create: `database/schema.ts`
- Create: `database/foodItems.ts`
- Create: `database/categories.ts`
- Create: `database/settings.ts`
- Create: `database/provider.tsx`

- [ ] **Step 1: Create database/schema.ts**

```typescript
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
```

- [ ] **Step 2: Create database/categories.ts**

```typescript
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
  // Move items in this category to "其他"
  const other = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM categories WHERE name = '其他'"
  );
  if (other) {
    await db.runAsync('UPDATE food_items SET categoryId = ? WHERE categoryId = ?', [other.id, id]);
  }
  await db.runAsync('DELETE FROM categories WHERE id = ? AND isDefault = 0', [id]);
}
```

- [ ] **Step 3: Create database/foodItems.ts**

```typescript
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
```

- [ ] **Step 4: Create database/settings.ts**

```typescript
import * as SQLite from 'expo-sqlite';

export async function getSetting(
  db: SQLite.SQLiteDatabase,
  key: string
): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(
  db: SQLite.SQLiteDatabase,
  key: string,
  value: string
): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}
```

- [ ] **Step 5: Create database/provider.tsx**

```tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SQLite from 'expo-sqlite';
import { initializeDatabase } from './schema';

const DatabaseContext = createContext<SQLite.SQLiteDatabase | null>(null);

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);

  useEffect(() => {
    async function setup() {
      const database = await SQLite.openDatabaseAsync('fridge.db');
      await initializeDatabase(database);
      setDb(database);
    }
    setup();
  }, []);

  if (!db) {
    return null; // or a loading spinner
  }

  return (
    <DatabaseContext.Provider value={db}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): SQLite.SQLiteDatabase {
  const db = useContext(DatabaseContext);
  if (!db) throw new Error('useDatabase must be used within DatabaseProvider');
  return db;
}
```

- [ ] **Step 6: Commit**

```bash
git add database/ constants/
git commit -m "feat: add database layer with SQLite schema, CRUD operations, and provider"
```

---

### Task 3: Utility Functions + Tests

**Files:**
- Create: `utils/dateHelpers.ts`
- Create: `utils/ocrParser.ts`
- Create: `__tests__/dateHelpers.test.ts`
- Create: `__tests__/ocrParser.test.ts`

- [ ] **Step 1: Create utils/dateHelpers.ts**

```typescript
export function daysLeft(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isExpired(expiryDate: string): boolean {
  return daysLeft(expiryDate) < 0;
}

export function isExpiringSoon(expiryDate: string, reminderDays: number): boolean {
  const days = daysLeft(expiryDate);
  return days >= 0 && days <= reminderDays;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysLeftText(days: number): string {
  if (days < 0) return `已过期${Math.abs(days)}天`;
  if (days === 0) return '今天到期';
  return `还剩${days}天`;
}

export type FreshnessLevel = 'fresh' | 'warning' | 'danger';

export function getFreshnessLevel(days: number): FreshnessLevel {
  if (days < 0) return 'danger';
  if (days <= 7) return 'warning';
  return 'fresh';
}
```

- [ ] **Step 2: Write tests for dateHelpers**

Create `__tests__/dateHelpers.test.ts`:

```typescript
import { daysLeft, isExpired, isExpiringSoon, daysLeftText, getFreshnessLevel, formatDate } from '../utils/dateHelpers';

function futureDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDate(d.toISOString());
}

function pastDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatDate(d.toISOString());
}

describe('daysLeft', () => {
  test('returns positive for future date', () => {
    expect(daysLeft(futureDate(5))).toBe(5);
  });

  test('returns 0 for today', () => {
    expect(daysLeft(futureDate(0))).toBe(0);
  });

  test('returns negative for past date', () => {
    expect(daysLeft(pastDate(3))).toBe(-3);
  });
});

describe('isExpired', () => {
  test('true for past date', () => {
    expect(isExpired(pastDate(1))).toBe(true);
  });

  test('false for today', () => {
    expect(isExpired(futureDate(0))).toBe(false);
  });

  test('false for future date', () => {
    expect(isExpired(futureDate(10))).toBe(false);
  });
});

describe('isExpiringSoon', () => {
  test('true when within reminder days', () => {
    expect(isExpiringSoon(futureDate(3), 7)).toBe(true);
  });

  test('false when beyond reminder days', () => {
    expect(isExpiringSoon(futureDate(10), 7)).toBe(false);
  });

  test('false when expired', () => {
    expect(isExpiringSoon(pastDate(1), 7)).toBe(false);
  });
});

describe('daysLeftText', () => {
  test('expired text', () => {
    expect(daysLeftText(-3)).toBe('已过期3天');
  });

  test('today text', () => {
    expect(daysLeftText(0)).toBe('今天到期');
  });

  test('future text', () => {
    expect(daysLeftText(5)).toBe('还剩5天');
  });
});

describe('getFreshnessLevel', () => {
  test('danger for expired', () => {
    expect(getFreshnessLevel(-1)).toBe('danger');
  });

  test('warning for 0-7 days', () => {
    expect(getFreshnessLevel(0)).toBe('warning');
    expect(getFreshnessLevel(7)).toBe('warning');
  });

  test('fresh for >7 days', () => {
    expect(getFreshnessLevel(8)).toBe('fresh');
  });
});
```

- [ ] **Step 3: Create utils/ocrParser.ts**

```typescript
export interface ParsedFoodItem {
  name: string | null;
  quantity: string | null;
  expiryDate: string | null;
  suggestedCategory: string | null;
}

const DATE_PATTERNS = [
  // 2026-03-30, 2026/03/30, 2026.03.30
  /(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/,
  // 保质期至2026年03月30日 or 到期日：2026年3月30日
  /(\d{4})年(\d{1,2})月(\d{1,2})日/,
  // 20260330
  /(\d{4})(\d{2})(\d{2})/,
];

const QUANTITY_PATTERN = /(\d+(?:\.\d+)?)\s*(g|kg|ml|mL|L|升|毫升|克|千克|个|包|瓶|盒|袋|罐|条|只|片|块|斤|两)/;

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  '蔬果': ['蔬菜', '水果', '苹果', '香蕉', '西红柿', '番茄', '白菜', '青菜', '黄瓜', '胡萝卜', '土豆', '洋葱', '生菜', '菠菜', '橙子', '葡萄', '草莓', '芒果', '梨', '桃'],
  '乳制品': ['牛奶', '酸奶', '奶酪', '芝士', '黄油', '奶油', '乳', '鲜奶', '纯牛奶'],
  '肉类': ['猪肉', '牛肉', '鸡肉', '羊肉', '鱼', '虾', '蟹', '鸭肉', '排骨', '里脊', '五花肉', '鸡胸', '鸡翅', '培根', '火腿', '香肠', '腊肉'],
  '零食': ['饼干', '薯片', '巧克力', '糖果', '坚果', '果干', '蛋糕', '面包', '曲奇', '瓜子', '花生'],
  '饮品': ['果汁', '可乐', '雪碧', '茶', '咖啡', '啤酒', '矿泉水', '饮料', '汽水', '豆浆'],
  '调味料': ['盐', '糖', '酱油', '醋', '味精', '鸡精', '料酒', '耗油', '蚝油', '辣椒', '花椒', '胡椒', '番茄酱', '沙拉酱'],
  '主食': ['米', '面条', '面粉', '馒头', '饺子', '馄饨', '米饭', '糯米', '年糕', '粉丝', '挂面'],
  '冷冻食品': ['冰淇淋', '雪糕', '冷冻', '速冻', '冻水饺', '冻馄饨', '冰棍'],
};

function parseDate(text: string): string | null {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10);
      const day = parseInt(match[3], 10);
      if (year >= 2020 && year <= 2030 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
  }
  return null;
}

function parseQuantity(text: string): string | null {
  const match = text.match(QUANTITY_PATTERN);
  return match ? match[0] : null;
}

function suggestCategory(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return category;
      }
    }
  }
  return null;
}

function parseName(text: string): string | null {
  // Take the first non-empty line that isn't just numbers/dates/quantities
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (const line of lines) {
    // Skip lines that are only numbers, dates, or very short
    if (/^\d+[\/\-.\s\d]*$/.test(line)) continue;
    if (line.length < 2) continue;
    // Return first meaningful line, trimmed to 20 chars
    return line.slice(0, 20);
  }
  return null;
}

export function parseOcrText(text: string): ParsedFoodItem {
  return {
    name: parseName(text),
    quantity: parseQuantity(text),
    expiryDate: parseDate(text),
    suggestedCategory: suggestCategory(text),
  };
}
```

- [ ] **Step 4: Write tests for ocrParser**

Create `__tests__/ocrParser.test.ts`:

```typescript
import { parseOcrText } from '../utils/ocrParser';

describe('parseOcrText', () => {
  test('parses date in YYYY-MM-DD format', () => {
    const result = parseOcrText('纯牛奶\n保质期至 2026-05-15\n250ml');
    expect(result.expiryDate).toBe('2026-05-15');
  });

  test('parses date in Chinese format', () => {
    const result = parseOcrText('酸奶\n到期日：2026年6月1日');
    expect(result.expiryDate).toBe('2026-06-01');
  });

  test('parses date with slashes', () => {
    const result = parseOcrText('面包\n2026/04/20');
    expect(result.expiryDate).toBe('2026-04-20');
  });

  test('parses quantity with unit', () => {
    const result = parseOcrText('纯牛奶 250ml');
    expect(result.quantity).toBe('250ml');
  });

  test('parses quantity with Chinese unit', () => {
    const result = parseOcrText('鸡蛋 6个');
    expect(result.quantity).toBe('6个');
  });

  test('suggests dairy category for milk', () => {
    const result = parseOcrText('蒙牛纯牛奶\n250ml');
    expect(result.suggestedCategory).toBe('乳制品');
  });

  test('suggests meat category', () => {
    const result = parseOcrText('新鲜猪肉\n500g');
    expect(result.suggestedCategory).toBe('肉类');
  });

  test('extracts name from first meaningful line', () => {
    const result = parseOcrText('蒙牛纯牛奶\n250ml\n2026-05-15');
    expect(result.name).toBe('蒙牛纯牛奶');
  });

  test('handles empty text', () => {
    const result = parseOcrText('');
    expect(result.name).toBeNull();
    expect(result.quantity).toBeNull();
    expect(result.expiryDate).toBeNull();
    expect(result.suggestedCategory).toBeNull();
  });
});
```

- [ ] **Step 5: Run tests**

```bash
npx jest --passWithNoTests
```

Expected: All tests pass.

- [ ] **Step 6: Commit**

```bash
git add utils/ __tests__/
git commit -m "feat: add date helpers and OCR parser with unit tests"
```

---

### Task 4: Navigation Layout + Root Setup

**Files:**
- Create: `app/_layout.tsx`
- Create: `app/(tabs)/_layout.tsx`

- [ ] **Step 1: Create app/_layout.tsx**

```tsx
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DatabaseProvider } from '../database/provider';
import { Colors } from '../constants/colors';

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.card },
          headerTintColor: Colors.text,
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-item"
          options={{
            title: '添加食材',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="scan"
          options={{
            title: '拍照识别',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="item/[id]"
          options={{
            title: '食材详情',
          }}
        />
      </Stack>
    </DatabaseProvider>
  );
}
```

- [ ] **Step 2: Create app/(tabs)/_layout.tsx**

```tsx
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          backgroundColor: Colors.card,
          borderTopColor: Colors.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        headerStyle: { backgroundColor: Colors.card },
        headerTintColor: Colors.text,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: '库存',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cube-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: '统计',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: '设置',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/
git commit -m "feat: add root layout with tab navigation"
```

---

### Task 5: Home Dashboard

**Files:**
- Create: `components/StatCard.tsx`
- Create: `components/FoodItemRow.tsx`
- Create: `components/FAB.tsx`
- Create: `components/EmptyState.tsx`
- Create: `app/(tabs)/index.tsx`

- [ ] **Step 1: Create components/StatCard.tsx**

```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

interface StatCardProps {
  label: string;
  value: number;
  color: string;
  bgColor: string;
}

export function StatCard({ label, value, color, bgColor }: StatCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: bgColor }]}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  value: {
    fontSize: 28,
    fontWeight: '800',
  },
  label: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
```

- [ ] **Step 2: Create components/FoodItemRow.tsx**

```tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors } from '../constants/colors';
import { FoodItemWithCategory } from '../database/foodItems';
import { daysLeftText, getFreshnessLevel } from '../utils/dateHelpers';

interface FoodItemRowProps {
  item: FoodItemWithCategory;
  onPress: (id: number) => void;
}

const FRESHNESS_COLORS = {
  fresh: { text: Colors.success, bg: Colors.successLight },
  warning: { text: Colors.warning, bg: Colors.warningLight },
  danger: { text: Colors.danger, bg: Colors.dangerLight },
};

export function FoodItemRow({ item, onPress }: FoodItemRowProps) {
  const level = getFreshnessLevel(item.daysLeft);
  const colors = FRESHNESS_COLORS[level];

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(item.id)} activeOpacity={0.7}>
      <Text style={styles.icon}>{item.categoryIcon}</Text>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.meta}>
          {item.categoryName}{item.quantity ? ` · ${item.quantity}` : ''}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: colors.bg }]}>
        <Text style={[styles.badgeText, { color: colors.text }]}>
          {daysLeftText(item.daysLeft)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  icon: {
    fontSize: 28,
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  meta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
```

- [ ] **Step 3: Create components/FAB.tsx**

```tsx
import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

interface FABProps {
  onManualAdd: () => void;
  onScan: () => void;
}

export function FAB({ onManualAdd, onScan }: FABProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.container}>
      {expanded && (
        <View style={styles.menu}>
          <TouchableOpacity style={styles.menuItem} onPress={() => { setExpanded(false); onScan(); }}>
            <Ionicons name="camera-outline" size={20} color={Colors.card} />
            <Text style={styles.menuText}>拍照识别</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => { setExpanded(false); onManualAdd(); }}>
            <Ionicons name="create-outline" size={20} color={Colors.card} />
            <Text style={styles.menuText}>手动添加</Text>
          </TouchableOpacity>
        </View>
      )}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.8}
      >
        <Ionicons name={expanded ? 'close' : 'add'} size={28} color={Colors.card} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    alignItems: 'flex-end',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  menu: {
    marginBottom: 12,
    gap: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  menuText: {
    color: Colors.card,
    fontSize: 14,
    fontWeight: '600',
  },
});
```

- [ ] **Step 4: Create components/EmptyState.tsx**

```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

interface EmptyStateProps {
  icon: string;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  icon: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
```

- [ ] **Step 5: Create app/(tabs)/index.tsx — Home dashboard**

```tsx
import React, { useCallback, useState } from 'react';
import { View, FlatList, StyleSheet, Text } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useDatabase } from '../../database/provider';
import { getExpiringItems, getStats, FoodItemWithCategory } from '../../database/foodItems';
import { getSetting } from '../../database/settings';
import { StatCard } from '../../components/StatCard';
import { FoodItemRow } from '../../components/FoodItemRow';
import { FAB } from '../../components/FAB';
import { EmptyState } from '../../components/EmptyState';
import { Colors } from '../../constants/colors';

export default function HomeScreen() {
  const db = useDatabase();
  const router = useRouter();
  const [stats, setStats] = useState({ total: 0, expiringSoon: 0, expired: 0 });
  const [expiringItems, setExpiringItems] = useState<FoodItemWithCategory[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [statsData, reminderDays] = await Promise.all([
      getStats(db),
      getSetting(db, 'reminder_days'),
    ]);
    setStats(statsData);

    const days = parseInt(reminderDays ?? '7', 10);
    const items = await getExpiringItems(db, days);
    setExpiringItems(items);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={expiringItems}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.statsRow}>
              <StatCard label="库存" value={stats.total} color={Colors.primary} bgColor="#e3f2fd" />
              <View style={{ width: 8 }} />
              <StatCard label="临期" value={stats.expiringSoon} color={Colors.warning} bgColor={Colors.warningLight} />
              <View style={{ width: 8 }} />
              <StatCard label="已过期" value={stats.expired} color={Colors.danger} bgColor={Colors.dangerLight} />
            </View>
            <Text style={styles.sectionTitle}>临期提醒</Text>
          </View>
        }
        renderItem={({ item }) => (
          <FoodItemRow item={item} onPress={(id) => router.push(`/item/${id}`)} />
        )}
        ListEmptyComponent={
          <EmptyState icon="✅" title="暂无临期食材" subtitle="所有食材都很新鲜" />
        }
      />
      <FAB
        onManualAdd={() => router.push('/add-item')}
        onScan={() => router.push('/scan')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    padding: 16,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
  },
});
```

- [ ] **Step 6: Commit**

```bash
git add components/ app/
git commit -m "feat: add home dashboard with stats cards, food item list, and FAB"
```

---

### Task 6: Add Item Form

**Files:**
- Create: `components/CategoryPicker.tsx`
- Create: `app/add-item.tsx`

- [ ] **Step 1: Create components/CategoryPicker.tsx**

```tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Colors } from '../constants/colors';
import { Category } from '../database/categories';

interface CategoryPickerProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function CategoryPicker({ categories, selectedId, onSelect }: CategoryPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {categories.map((cat) => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.chip, selectedId === cat.id && styles.chipSelected]}
          onPress={() => onSelect(cat.id)}
        >
          <Text style={styles.icon}>{cat.icon}</Text>
          <Text style={[styles.label, selectedId === cat.id && styles.labelSelected]}>
            {cat.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  chipSelected: {
    backgroundColor: '#e3f2fd',
    borderColor: Colors.primary,
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  labelSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Create app/add-item.tsx**

```tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useDatabase } from '../database/provider';
import { addFoodItem, getFoodItemById, updateFoodItem } from '../database/foodItems';
import { getAllCategories, Category } from '../database/categories';
import { CategoryPicker } from '../components/CategoryPicker';
import { Colors } from '../constants/colors';
import { formatDate } from '../utils/dateHelpers';

export default function AddItemScreen() {
  const db = useDatabase();
  const router = useRouter();
  const params = useLocalSearchParams<{
    editId?: string;
    prefillName?: string;
    prefillQuantity?: string;
    prefillExpiryDate?: string;
    prefillCategoryName?: string;
    prefillImageUri?: string;
  }>();

  const [name, setName] = useState(params.prefillName ?? '');
  const [quantity, setQuantity] = useState(params.prefillQuantity ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [expiryDate, setExpiryDate] = useState<Date>(
    params.prefillExpiryDate ? new Date(params.prefillExpiryDate) : new Date()
  );
  const [note, setNote] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    loadCategories();
    if (params.editId) loadItem(parseInt(params.editId, 10));
  }, []);

  async function loadCategories() {
    const cats = await getAllCategories(db);
    setCategories(cats);

    // Auto-select category from prefill
    if (params.prefillCategoryName) {
      const match = cats.find(c => c.name === params.prefillCategoryName);
      if (match) setCategoryId(match.id);
    }
    // Default to first category if none selected
    if (!categoryId && !params.prefillCategoryName && cats.length > 0) {
      setCategoryId(cats[0].id);
    }
  }

  async function loadItem(id: number) {
    const item = await getFoodItemById(db, id);
    if (item) {
      setName(item.name);
      setQuantity(item.quantity ?? '');
      setCategoryId(item.categoryId);
      setExpiryDate(new Date(item.expiryDate));
      setNote(item.note ?? '');
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('提示', '请输入食材名称');
      return;
    }
    if (!categoryId) {
      Alert.alert('提示', '请选择分类');
      return;
    }

    const data = {
      name: name.trim(),
      quantity: quantity.trim() || undefined,
      categoryId,
      expiryDate: formatDate(expiryDate.toISOString()),
      note: note.trim() || undefined,
      imageUri: params.prefillImageUri || undefined,
    };

    if (params.editId) {
      await updateFoodItem(db, parseInt(params.editId, 10), data);
    } else {
      await addFoodItem(db, data);
    }
    router.back();
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>名称 *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="如：牛奶、鸡蛋"
          placeholderTextColor={Colors.textSecondary}
        />

        <Text style={styles.label}>规格/数量</Text>
        <TextInput
          style={styles.input}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="如：250ml、6个"
          placeholderTextColor={Colors.textSecondary}
        />

        <Text style={styles.label}>分类 *</Text>
        <CategoryPicker
          categories={categories}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />

        <Text style={[styles.label, { marginTop: 16 }]}>到期日 *</Text>
        <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateText}>{formatDate(expiryDate.toISOString())}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={expiryDate}
            mode="date"
            display="default"
            onChange={(_, date) => {
              setShowDatePicker(false);
              if (date) setExpiryDate(date);
            }}
          />
        )}

        <Text style={styles.label}>备注</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={note}
          onChangeText={setNote}
          placeholder="如：开封后3天内食用"
          placeholderTextColor={Colors.textSecondary}
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>{params.editId ? '保存修改' : '添加食材'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  form: { padding: 16 },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  dateButton: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateText: {
    fontSize: 15,
    color: Colors.text,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  saveText: {
    color: Colors.card,
    fontSize: 16,
    fontWeight: '700',
  },
});
```

- [ ] **Step 3: Install DateTimePicker dependency**

```bash
npx expo install @react-native-community/datetimepicker
```

- [ ] **Step 4: Commit**

```bash
git add components/CategoryPicker.tsx app/add-item.tsx
git commit -m "feat: add item form with category picker and date picker"
```

---

### Task 7: Inventory List

**Files:**
- Create: `components/CategoryFilterBar.tsx`
- Create: `app/(tabs)/inventory.tsx`

- [ ] **Step 1: Create components/CategoryFilterBar.tsx**

```tsx
import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { Category } from '../database/categories';

interface CategoryFilterBarProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export function CategoryFilterBar({ categories, selectedId, onSelect }: CategoryFilterBarProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      <TouchableOpacity
        style={[styles.chip, selectedId === null && styles.chipSelected]}
        onPress={() => onSelect(null)}
      >
        <Text style={[styles.label, selectedId === null && styles.labelSelected]}>全部</Text>
      </TouchableOpacity>
      {categories.map((cat) => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.chip, selectedId === cat.id && styles.chipSelected]}
          onPress={() => onSelect(cat.id)}
        >
          <Text style={styles.icon}>{cat.icon}</Text>
          <Text style={[styles.label, selectedId === cat.id && styles.labelSelected]}>
            {cat.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  chipSelected: { backgroundColor: '#e3f2fd', borderColor: Colors.primary },
  icon: { fontSize: 14 },
  label: { fontSize: 13, color: Colors.textSecondary },
  labelSelected: { color: Colors.primary, fontWeight: '600' },
});
```

- [ ] **Step 2: Create app/(tabs)/inventory.tsx**

```tsx
import React, { useCallback, useState } from 'react';
import {
  View, FlatList, TextInput, StyleSheet, Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { useDatabase } from '../../database/provider';
import { getActiveFoodItems, updateFoodItemStatus, deleteFoodItem, FoodItemWithCategory } from '../../database/foodItems';
import { getAllCategories, Category } from '../../database/categories';
import { FoodItemRow } from '../../components/FoodItemRow';
import { CategoryFilterBar } from '../../components/CategoryFilterBar';
import { EmptyState } from '../../components/EmptyState';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { RectButton } from 'react-native-gesture-handler';

function SwipeActions({ onConsume, onDiscard, onDelete }: {
  onConsume: () => void; onDiscard: () => void; onDelete: () => void;
}) {
  return (
    <View style={styles.swipeActions}>
      <RectButton style={[styles.swipeBtn, { backgroundColor: Colors.success }]} onPress={onConsume}>
        <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
      </RectButton>
      <RectButton style={[styles.swipeBtn, { backgroundColor: Colors.warning }]} onPress={onDiscard}>
        <Ionicons name="trash-outline" size={20} color="#fff" />
      </RectButton>
      <RectButton style={[styles.swipeBtn, { backgroundColor: Colors.danger }]} onPress={onDelete}>
        <Ionicons name="close-circle-outline" size={20} color="#fff" />
      </RectButton>
    </View>
  );
}

export default function InventoryScreen() {
  const db = useDatabase();
  const router = useRouter();
  const [items, setItems] = useState<FoodItemWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [search, selectedCategory])
  );

  async function loadData() {
    const [itemsData, catsData] = await Promise.all([
      getActiveFoodItems(db, search || undefined, selectedCategory ?? undefined),
      getAllCategories(db),
    ]);
    setItems(itemsData);
    setCategories(catsData);
  }

  async function handleConsume(id: number) {
    await updateFoodItemStatus(db, id, 'consumed');
    loadData();
  }

  async function handleDiscard(id: number) {
    await updateFoodItemStatus(db, id, 'discarded');
    loadData();
  }

  async function handleDelete(id: number) {
    Alert.alert('确认删除', '删除后不可恢复，确定要删除吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await deleteFoodItem(db, id);
          loadData();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={Colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="搜索食材..."
          placeholderTextColor={Colors.textSecondary}
        />
      </View>
      <CategoryFilterBar
        categories={categories}
        selectedId={selectedCategory}
        onSelect={setSelectedCategory}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Swipeable
            renderRightActions={() => (
              <SwipeActions
                onConsume={() => handleConsume(item.id)}
                onDiscard={() => handleDiscard(item.id)}
                onDelete={() => handleDelete(item.id)}
              />
            )}
          >
            <FoodItemRow item={item} onPress={(id) => router.push(`/item/${id}`)} />
          </Swipeable>
        )}
        ListEmptyComponent={
          <EmptyState icon="📦" title="暂无库存" subtitle="点击右下角按钮添加食材" />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    margin: 16,
    marginBottom: 0,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 15,
    color: Colors.text,
  },
  list: { padding: 16 },
  swipeActions: { flexDirection: 'row', alignItems: 'center' },
  swipeBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 50,
    height: '85%',
    borderRadius: 8,
    marginLeft: 4,
  },
});
```

- [ ] **Step 3: Commit**

```bash
git add components/CategoryFilterBar.tsx app/\(tabs\)/inventory.tsx
git commit -m "feat: add inventory list with search, filter, and swipe actions"
```

---

### Task 8: Item Detail Page

**Files:**
- Create: `app/item/[id].tsx`

- [ ] **Step 1: Create app/item/[id].tsx**

```tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../database/provider';
import { getFoodItemById, updateFoodItemStatus, deleteFoodItem, FoodItemWithCategory } from '../../database/foodItems';
import { Colors } from '../../constants/colors';
import { daysLeftText, getFreshnessLevel, formatDate } from '../../utils/dateHelpers';

export default function ItemDetailScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<FoodItemWithCategory | null>(null);

  useEffect(() => {
    loadItem();
  }, [id]);

  async function loadItem() {
    const data = await getFoodItemById(db, parseInt(id!, 10));
    setItem(data);
  }

  async function handleStatusChange(status: 'consumed' | 'discarded') {
    const label = status === 'consumed' ? '已吃完' : '已丢弃';
    Alert.alert(`标记为${label}`, `确定将「${item?.name}」标记为${label}吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: async () => {
          await updateFoodItemStatus(db, parseInt(id!, 10), status);
          router.back();
        },
      },
    ]);
  }

  async function handleDelete() {
    Alert.alert('确认删除', '删除后不可恢复，确定要删除吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await deleteFoodItem(db, parseInt(id!, 10));
          router.back();
        },
      },
    ]);
  }

  if (!item) return null;

  const level = getFreshnessLevel(item.daysLeft);
  const freshnessColor = level === 'danger' ? Colors.danger : level === 'warning' ? Colors.warning : Colors.success;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.icon}>{item.categoryIcon}</Text>
        <Text style={styles.name}>{item.name}</Text>
        <View style={[styles.badge, { backgroundColor: freshnessColor + '20' }]}>
          <Text style={[styles.badgeText, { color: freshnessColor }]}>
            {daysLeftText(item.daysLeft)}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <DetailRow label="分类" value={`${item.categoryIcon} ${item.categoryName}`} />
        {item.quantity && <DetailRow label="规格/数量" value={item.quantity} />}
        <DetailRow label="到期日" value={formatDate(item.expiryDate)} />
        {item.note && <DetailRow label="备注" value={item.note} />}
        <DetailRow label="添加时间" value={item.createdAt} />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: '#e3f2fd' }]}
          onPress={() => router.push({ pathname: '/add-item', params: { editId: id } })}
        >
          <Ionicons name="create-outline" size={20} color={Colors.primary} />
          <Text style={[styles.actionText, { color: Colors.primary }]}>编辑</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: Colors.successLight }]}
          onPress={() => handleStatusChange('consumed')}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.success} />
          <Text style={[styles.actionText, { color: Colors.success }]}>已吃完</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: Colors.warningLight }]}
          onPress={() => handleStatusChange('discarded')}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.warning} />
          <Text style={[styles.actionText, { color: Colors.warning }]}>丢弃</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Ionicons name="close-circle-outline" size={18} color={Colors.danger} />
        <Text style={styles.deleteText}>删除此记录</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { alignItems: 'center', paddingVertical: 24 },
  icon: { fontSize: 48 },
  name: { fontSize: 22, fontWeight: '700', color: Colors.text, marginTop: 8 },
  badge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, marginTop: 8 },
  badgeText: { fontSize: 14, fontWeight: '600' },
  card: {
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
  },
  detailLabel: { fontSize: 14, color: Colors.textSecondary },
  detailValue: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 20,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  actionText: { fontSize: 14, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 40,
    gap: 4,
  },
  deleteText: { fontSize: 14, color: Colors.danger },
});
```

- [ ] **Step 2: Commit**

```bash
git add app/item/
git commit -m "feat: add item detail page with edit, consume, discard, delete actions"
```

---

### Task 9: Statistics Charts

**Files:**
- Create: `app/(tabs)/stats.tsx`

- [ ] **Step 1: Create app/(tabs)/stats.tsx**

```tsx
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useDatabase } from '../../database/provider';
import { getMonthlyWasteStats, getCategoryDistribution } from '../../database/foodItems';
import { EmptyState } from '../../components/EmptyState';
import { Colors } from '../../constants/colors';

const CHART_WIDTH = Dimensions.get('window').width - 32;

const PIE_COLORS = [
  '#1976d2', '#42a5f5', '#4caf50', '#ff9800', '#e91e63',
  '#9c27b0', '#00bcd4', '#ff5722', '#795548',
];

export default function StatsScreen() {
  const db = useDatabase();
  const [monthlyData, setMonthlyData] = useState<{ month: string; count: number }[]>([]);
  const [categoryData, setCategoryData] = useState<{ name: string; icon: string; count: number }[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [monthly, category] = await Promise.all([
      getMonthlyWasteStats(db),
      getCategoryDistribution(db),
    ]);
    setMonthlyData(monthly);
    setCategoryData(category);
  }

  const hasMonthly = monthlyData.length > 0;
  const hasCategory = categoryData.length > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>过期/丢弃趋势（近12个月）</Text>
      {hasMonthly ? (
        <View style={styles.chartCard}>
          <LineChart
            data={{
              labels: monthlyData.map(d => d.month.slice(5)), // MM only
              datasets: [{ data: monthlyData.map(d => d.count) }],
            }}
            width={CHART_WIDTH - 32}
            height={200}
            chartConfig={{
              backgroundColor: Colors.card,
              backgroundGradientFrom: Colors.card,
              backgroundGradientTo: Colors.card,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
              labelColor: () => Colors.textSecondary,
              propsForDots: { r: '4', strokeWidth: '2', stroke: Colors.primary },
            }}
            bezier
            style={styles.chart}
          />
        </View>
      ) : (
        <EmptyState icon="📈" title="暂无趋势数据" subtitle="标记食材为已吃完或丢弃后开始统计" />
      )}

      <Text style={styles.sectionTitle}>当前库存分类占比</Text>
      {hasCategory ? (
        <View style={styles.chartCard}>
          <PieChart
            data={categoryData.map((d, i) => ({
              name: `${d.icon} ${d.name}`,
              population: d.count,
              color: PIE_COLORS[i % PIE_COLORS.length],
              legendFontColor: Colors.text,
              legendFontSize: 13,
            }))}
            width={CHART_WIDTH - 32}
            height={200}
            chartConfig={{
              color: () => Colors.primary,
            }}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="0"
          />
        </View>
      ) : (
        <EmptyState icon="📊" title="暂无库存数据" subtitle="开始添加食材吧" />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
    marginTop: 8,
  },
  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  chart: { borderRadius: 8 },
});
```

- [ ] **Step 2: Commit**

```bash
git add app/\(tabs\)/stats.tsx
git commit -m "feat: add statistics page with line chart and pie chart"
```

---

### Task 10: Settings Page (Category Management + Reminder Config)

**Files:**
- Create: `app/(tabs)/settings.tsx`

- [ ] **Step 1: Create app/(tabs)/settings.tsx**

```tsx
import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, TextInput, Modal,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../database/provider';
import { getAllCategories, addCategory, updateCategory, deleteCategory, Category } from '../../database/categories';
import { getSetting, setSetting } from '../../database/settings';
import { Colors } from '../../constants/colors';

const EMOJI_OPTIONS = ['🥬', '🥛', '🥩', '🍪', '🥤', '🧂', '🍚', '🧊', '📦', '🍎', '🥚', '🧀', '🍕', '🍔', '🌮', '🥗', '🍜', '🍰'];

export default function SettingsScreen() {
  const db = useDatabase();
  const [categories, setCategories] = useState<Category[]>([]);
  const [reminderDays, setReminderDays] = useState('7');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📦');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [cats, days] = await Promise.all([
      getAllCategories(db),
      getSetting(db, 'reminder_days'),
    ]);
    setCategories(cats);
    setReminderDays(days ?? '7');
  }

  async function handleSaveReminder(value: string) {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 1 || num > 30) {
      Alert.alert('提示', '请输入1-30之间的数字');
      return;
    }
    await setSetting(db, 'reminder_days', String(num));
    setReminderDays(String(num));
  }

  function openAddCategory() {
    setEditingCategory(null);
    setCatName('');
    setCatIcon('📦');
    setModalVisible(true);
  }

  function openEditCategory(cat: Category) {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setModalVisible(true);
  }

  async function handleSaveCategory() {
    if (!catName.trim()) {
      Alert.alert('提示', '请输入分类名称');
      return;
    }
    if (editingCategory) {
      await updateCategory(db, editingCategory.id, catName.trim(), catIcon);
    } else {
      await addCategory(db, catName.trim(), catIcon);
    }
    setModalVisible(false);
    loadData();
  }

  async function handleDeleteCategory(cat: Category) {
    if (cat.isDefault) {
      Alert.alert('提示', '默认分类不能删除');
      return;
    }
    Alert.alert('确认删除', `删除「${cat.name}」分类？该分类下的食材将移到"其他"`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(db, cat.id);
          loadData();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>临期提醒</Text>
        <View style={styles.reminderRow}>
          <Text style={styles.reminderLabel}>提前提醒天数</Text>
          <TextInput
            style={styles.reminderInput}
            value={reminderDays}
            onChangeText={setReminderDays}
            onBlur={() => handleSaveReminder(reminderDays)}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Text style={styles.reminderUnit}>天</Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>分类管理</Text>
          <TouchableOpacity onPress={openAddCategory}>
            <Ionicons name="add-circle-outline" size={24} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.categoryRow}>
              <Text style={styles.categoryIcon}>{item.icon}</Text>
              <Text style={styles.categoryName}>{item.name}</Text>
              {item.isDefault ? (
                <Text style={styles.defaultBadge}>默认</Text>
              ) : (
                <View style={styles.categoryActions}>
                  <TouchableOpacity onPress={() => openEditCategory(item)}>
                    <Ionicons name="create-outline" size={18} color={Colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteCategory(item)}>
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>关于</Text>
        <Text style={styles.aboutText}>智能冰箱管家 v1.0.0</Text>
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingCategory ? '编辑分类' : '添加分类'}
            </Text>
            <Text style={styles.label}>图标</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_OPTIONS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={[styles.emojiBtn, catIcon === emoji && styles.emojiBtnSelected]}
                  onPress={() => setCatIcon(emoji)}
                >
                  <Text style={styles.emoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>名称</Text>
            <TextInput
              style={styles.modalInput}
              value={catName}
              onChangeText={setCatName}
              placeholder="分类名称"
              placeholderTextColor={Colors.textSecondary}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveCategory}>
                <Text style={styles.confirmText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 16 },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  reminderRow: { flexDirection: 'row', alignItems: 'center' },
  reminderLabel: { flex: 1, fontSize: 14, color: Colors.text },
  reminderInput: {
    width: 50,
    textAlign: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 6,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reminderUnit: { fontSize: 14, color: Colors.textSecondary, marginLeft: 6 },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
  },
  categoryIcon: { fontSize: 22, marginRight: 10 },
  categoryName: { flex: 1, fontSize: 14, color: Colors.text },
  defaultBadge: {
    fontSize: 11,
    color: Colors.textSecondary,
    backgroundColor: Colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  categoryActions: { flexDirection: 'row', gap: 12 },
  aboutText: { fontSize: 13, color: Colors.textSecondary },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 8 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiBtnSelected: { backgroundColor: '#e3f2fd', borderWidth: 2, borderColor: Colors.primary },
  emoji: { fontSize: 20 },
  modalInput: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  cancelText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },
  confirmBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  confirmText: { fontSize: 14, color: Colors.card, fontWeight: '600' },
});
```

- [ ] **Step 2: Commit**

```bash
git add app/\(tabs\)/settings.tsx
git commit -m "feat: add settings page with category management and reminder config"
```

---

### Task 11: Camera + OCR Scanning

**Files:**
- Create: `app/scan.tsx`

- [ ] **Step 1: Create app/scan.tsx**

```tsx
import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { Ionicons } from '@expo/vector-icons';
import { parseOcrText } from '../utils/ocrParser';
import { Colors } from '../constants/colors';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  async function processImage(uri: string) {
    setProcessing(true);
    try {
      const result = await TextRecognition.recognize(uri);
      const text = result.text;
      if (!text.trim()) {
        Alert.alert('识别结果', '未能从图片中识别出文字，请尝试重新拍照或手动录入');
        setProcessing(false);
        return;
      }
      const parsed = parseOcrText(text);
      // Navigate to add-item with prefilled data
      router.replace({
        pathname: '/add-item',
        params: {
          prefillName: parsed.name ?? '',
          prefillQuantity: parsed.quantity ?? '',
          prefillExpiryDate: parsed.expiryDate ?? '',
          prefillCategoryName: parsed.suggestedCategory ?? '',
          prefillImageUri: uri,
        },
      });
    } catch (error) {
      Alert.alert('识别失败', '处理图片时出错，请重试');
    } finally {
      setProcessing(false);
    }
  }

  async function handleCapture() {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
    if (photo) {
      await processImage(photo.uri);
    }
  }

  async function handlePickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  }

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={48} color={Colors.textSecondary} />
        <Text style={styles.permissionText}>需要相机权限来拍照识别食材</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>授权相机</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} ref={cameraRef} facing="back">
        <View style={styles.overlay}>
          <View style={styles.frame} />
          <Text style={styles.hint}>将食材包装对准框内拍照</Text>
        </View>
      </CameraView>

      {processing && (
        <View style={styles.processingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.processingText}>正在识别...</Text>
        </View>
      )}

      <View style={styles.controls}>
        <TouchableOpacity style={styles.albumBtn} onPress={handlePickImage}>
          <Ionicons name="images-outline" size={24} color={Colors.text} />
          <Text style={styles.albumText}>相册</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.captureBtn} onPress={handleCapture} disabled={processing}>
          <View style={styles.captureInner} />
        </TouchableOpacity>
        <View style={{ width: 60 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frame: {
    width: 280,
    height: 200,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 12,
  },
  hint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    marginTop: 16,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 24,
    backgroundColor: '#000',
  },
  albumBtn: { alignItems: 'center', width: 60 },
  albumText: { color: Colors.textSecondary, fontSize: 11, marginTop: 4 },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  permissionText: {
    fontSize: 15,
    color: Colors.text,
    marginTop: 12,
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  permissionBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
```

- [ ] **Step 2: Commit**

```bash
git add app/scan.tsx
git commit -m "feat: add camera scan page with ML Kit OCR and auto-parsing"
```

---

### Task 12: Expiry Reminder Notifications

**Files:**
- Create: `utils/notifications.ts`
- Modify: `app/_layout.tsx` (add notification setup)

- [ ] **Step 1: Create utils/notifications.ts**

```typescript
import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import { getExpiringItems } from '../database/foodItems';
import { getSetting } from '../database/settings';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleExpiryCheck(db: SQLite.SQLiteDatabase): Promise<void> {
  // Cancel existing scheduled notifications
  await Notifications.cancelAllScheduledNotificationsAsync();

  const reminderDays = await getSetting(db, 'reminder_days');
  const days = parseInt(reminderDays ?? '7', 10);
  const items = await getExpiringItems(db, days);

  if (items.length === 0) return;

  // Schedule daily notification at 9:00 AM
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '智能冰箱管家',
      body: `您有 ${items.length} 个食材即将过期，请及时处理`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 9,
      minute: 0,
    },
  });
}
```

- [ ] **Step 2: Modify app/_layout.tsx to add notification setup**

Add notification initialization to the root layout. The full updated file:

```tsx
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DatabaseProvider, useDatabase } from '../database/provider';
import { Colors } from '../constants/colors';
import { requestNotificationPermission, scheduleExpiryCheck } from '../utils/notifications';

function NotificationSetup() {
  const db = useDatabase();

  useEffect(() => {
    async function setup() {
      const granted = await requestNotificationPermission();
      if (granted) {
        await scheduleExpiryCheck(db);
      }
    }
    setup();
  }, []);

  return null;
}

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <NotificationSetup />
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.card },
          headerTintColor: Colors.text,
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-item"
          options={{
            title: '添加食材',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="scan"
          options={{
            title: '拍照识别',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="item/[id]"
          options={{
            title: '食材详情',
          }}
        />
      </Stack>
    </DatabaseProvider>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add utils/notifications.ts app/_layout.tsx
git commit -m "feat: add expiry reminder notifications scheduled daily at 9AM"
```

---

### Task 13: Build APK

**Files:**
- Create: `eas.json`

- [ ] **Step 1: Create eas.json for build config**

```json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      },
      "distribution": "internal"
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

- [ ] **Step 2: Run tests before build**

```bash
npx jest --passWithNoTests
```

Expected: All tests pass.

- [ ] **Step 3: Build APK**

```bash
npx eas build -p android --profile preview --local
```

This produces a `.apk` file in the project directory that can be installed on any Android device.

If `--local` fails due to Android SDK not being available, use cloud build:

```bash
npx eas build -p android --profile preview
```

- [ ] **Step 4: Final commit**

```bash
git add eas.json
git commit -m "feat: add EAS build config for APK generation"
```

---

## Self-Review Checklist

| Spec Requirement | Task |
|---|---|
| P0: Manual entry | Task 6 (AddItem form) |
| P0: Inventory list (sorted, searchable) | Task 7 |
| P1: Statistics charts (line + pie) | Task 9 |
| P1: Custom category management | Task 10 |
| P1: Data persistence (SQLite) | Task 2 |
| P2: Photo OCR recognition | Task 11 |
| P2: Recognition correction page | Task 6 (reused with prefill params) |
| P2: Expiry reminders | Task 12 |
| P3: Consumption records | Task 7 (swipe actions) + Task 8 (detail page) |
| APK output | Task 13 |

All spec requirements covered. No placeholders found. Type names and function signatures are consistent across tasks.
