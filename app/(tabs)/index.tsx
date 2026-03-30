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
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: 16 },
  statsRow: { flexDirection: 'row', marginBottom: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 12 },
});
