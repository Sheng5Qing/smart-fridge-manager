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
