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
