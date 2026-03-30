import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import { getExpiringItems } from '../database/foodItems';
import { getSetting } from '../database/settings';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleExpiryCheck(db: SQLite.SQLiteDatabase): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const reminderDays = await getSetting(db, 'reminder_days');
  const days = parseInt(reminderDays ?? '7', 10);
  const items = await getExpiringItems(db, days);

  if (items.length === 0) return;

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
