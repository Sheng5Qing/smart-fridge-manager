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
