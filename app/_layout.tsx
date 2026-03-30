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
        <Stack.Screen name="add-item" options={{ title: '添加食材', presentation: 'modal' }} />
        <Stack.Screen name="scan" options={{ title: '拍照识别', presentation: 'modal' }} />
        <Stack.Screen name="item/[id]" options={{ title: '食材详情' }} />
      </Stack>
    </DatabaseProvider>
  );
}
