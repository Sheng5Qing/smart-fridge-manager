export interface ParsedFoodItem {
  name: string | null;
  quantity: string | null;
  expiryDate: string | null;
  suggestedCategory: string | null;
}

const DATE_PATTERNS = [
  /(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/,
  /(\d{4})年(\d{1,2})月(\d{1,2})日/,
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
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (const line of lines) {
    if (/^\d+[\/\-.\s\d]*$/.test(line)) continue;
    if (line.length < 2) continue;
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
