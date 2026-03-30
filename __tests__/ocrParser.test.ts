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
