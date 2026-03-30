# Smart Fridge Manager - Design Spec

## Overview

A Chinese-language Android app that manages fridge inventory. Users can manually add food items or use camera OCR to auto-recognize them. The app tracks expiry dates, sends reminders for items nearing expiry, and provides statistics on food waste.

## Tech Stack

| Component | Choice |
|-----------|--------|
| Framework | React Native + Expo SDK 52+ |
| Language | TypeScript |
| Navigation | expo-router (file-based routing) |
| Database | SQLite (expo-sqlite) |
| Charts | react-native-chart-kit |
| Camera | expo-camera + expo-image-picker |
| OCR | @react-native-ml-kit/text-recognition (Google ML Kit) |
| Notifications | expo-notifications (local push) |
| Build | EAS Build (`eas build -p android --profile preview`) |

## UI Style

Modern minimalist — blue/white color palette, clean lines, clear information hierarchy.

**Primary colors:**
- Primary: #1976d2 (blue)
- Background: #f5f5f5
- Card background: #ffffff
- Warning (expiring soon): #ff8f00
- Danger (expired): #d32f2f
- Text primary: #1a1a2e
- Text secondary: #9e9e9e

## Navigation Structure

Bottom tab navigator with 4 tabs:

| Tab | Icon | Page |
|-----|------|------|
| 首页 | home | Dashboard — stats cards + expiry reminder list + FAB |
| 库存 | package | Full inventory list — search, filter, sort |
| 统计 | bar-chart | Charts — line chart + pie chart |
| 设置 | settings | Category management + reminder config |

Additional screens (stack/modal):
- AddItemScreen — manual entry form
- ScanScreen — camera → OCR → confirm/correct
- ItemDetailScreen — view/edit/delete single item

## Data Model

### FoodItem Table

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| name | TEXT NOT NULL | Food name (e.g. "牛奶") |
| quantity | TEXT | Quantity/spec (e.g. "250g", "6个") |
| categoryId | INTEGER FK | References Category.id |
| expiryDate | TEXT NOT NULL | ISO date YYYY-MM-DD |
| note | TEXT | Notes (e.g. "开封后3天内食用") |
| status | TEXT DEFAULT 'active' | 'active' / 'consumed' / 'discarded' |
| statusDate | TEXT | Date when consumed/discarded |
| imageUri | TEXT | Photo path from OCR scan |
| createdAt | TEXT | ISO timestamp |
| updatedAt | TEXT | ISO timestamp |

### Category Table

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| name | TEXT NOT NULL | Category name |
| icon | TEXT | Emoji icon |
| isDefault | INTEGER | 1 = built-in, cannot delete |
| sortOrder | INTEGER | Display order |

Default categories:
1. 蔬果 🥬
2. 乳制品 🥛
3. 肉类 🥩
4. 零食 🍪
5. 饮品 🥤
6. 调味料 🧂
7. 主食 🍚
8. 冷冻食品 🧊
9. 其他 📦

### Settings Table (KV store)

| Key | Default | Description |
|-----|---------|-------------|
| reminder_days | "7" | Days before expiry to trigger reminder |

## Page Designs

### Home (首页)

- **Stats row**: 3 cards — total inventory count, expiring soon count, expired count
- **Reminder list**: Items where `daysLeft <= reminder_days`, sorted ascending by daysLeft
  - Each item shows: name, quantity, category icon, days remaining (color-coded)
  - Expired items shown in red at top
- **FAB button** (bottom-right): Expands to show "手动添加" and "拍照识别"

### Inventory (库存)

- **Search bar** at top: filters by name (fuzzy match)
- **Category filter**: Horizontal scrollable tag bar, tap to filter
- **List**: All active items sorted by daysLeft ascending
  - Each row: category icon, name, quantity, expiry date, days-left badge
  - Color coding: green (>7 days), orange (1-7 days), red (expired)
- **Swipe actions**: Left swipe reveals "已吃完" / "丢弃" / "删除"
- **Tap**: Opens ItemDetailScreen

### Statistics (统计)

- **Line chart** (top half): Monthly count of expired + discarded items over last 12 months
  - X-axis: months, Y-axis: count
- **Pie chart** (bottom half): Current active inventory by category
  - Shows category name + percentage
- **Empty state**: Friendly illustration + "开始添加食材吧" prompt

### Add Item (手动添加)

Form fields:
1. 名称 (required, text input)
2. 规格/数量 (text input, e.g. "250g")
3. 分类 (category picker, shows all categories)
4. 到期日 (date picker, required)
5. 备注 (multiline text input, optional)

Save button at bottom. Validation: name and expiryDate required.

### Scan (拍照识别)

Flow:
1. Camera view with capture button + album picker button
2. After capture/select → loading overlay "正在识别..."
3. ML Kit extracts text from image
4. Rule-based parsing:
   - Name: largest/most prominent text block
   - Date: regex match for date patterns (YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD, 到期日, 保质期至, etc.)
   - Quantity: regex match for weight/count patterns (数字+g/kg/ml/L/个/包/瓶 etc.)
   - Category: keyword matching against category names
5. Confirm/correct page: Pre-filled AddItem form, user can edit any field
6. Save to database

### Item Detail

- Full display of all fields
- Edit button → same form as AddItem, pre-filled
- Delete button with confirmation dialog
- Status actions: "标记已吃完" / "标记已丢弃"

### Settings (设置)

- **分类管理**: List of categories, add/edit/delete (defaults cannot be deleted)
- **临期提醒**: Number picker for reminder days (1-30, default 7)
- **关于**: App version info

## Expiry Reminder System

- On app launch: query items where `daysLeft <= reminder_days AND status = 'active'`
- Local notification: Scheduled daily at 9:00 AM via expo-notifications
  - Notification body: "您有 X 个食材即将过期，请及时处理"
  - Tap notification → opens app to home screen
- Home screen always shows real-time reminder list

## Feature Priority Mapping

| Priority | Feature | Status |
|----------|---------|--------|
| P0 | Manual entry | Core |
| P0 | Inventory list (sorted, searchable) | Core |
| P1 | Statistics charts (line + pie) | Core |
| P1 | Custom category management | Core |
| P1 | Data persistence (SQLite) | Core |
| P2 | Photo OCR recognition | Core |
| P2 | Recognition correction page | Core |
| P2 | Expiry reminders (configurable + notification) | Core |
| P3 | Consumption records (eaten/discarded + stats) | Core |

All features will be implemented. P0/P1 built first, P2/P3 follow.

## Project Structure

```
smart-fridge-manager/
├── app/                    # expo-router pages
│   ├── (tabs)/             # tab layout
│   │   ├── index.tsx       # Home
│   │   ├── inventory.tsx   # Inventory list
│   │   ├── stats.tsx       # Statistics
│   │   └── settings.tsx    # Settings
│   ├── add-item.tsx        # Add item form
│   ├── scan.tsx            # Camera + OCR
│   ├── item/[id].tsx       # Item detail
│   └── _layout.tsx         # Root layout
├── components/             # Reusable components
├── database/               # SQLite schema, migrations, queries
├── hooks/                  # Custom hooks
├── utils/                  # OCR parsing, date helpers
├── constants/              # Colors, default categories
└── assets/                 # Icons, images
```
