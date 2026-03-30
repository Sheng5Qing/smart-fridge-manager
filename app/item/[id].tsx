import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../database/provider';
import { getFoodItemById, updateFoodItemStatus, deleteFoodItem, FoodItemWithCategory } from '../../database/foodItems';
import { Colors } from '../../constants/colors';
import { daysLeftText, getFreshnessLevel, formatDate } from '../../utils/dateHelpers';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function ItemDetailScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<FoodItemWithCategory | null>(null);

  useEffect(() => { loadItem(); }, [id]);

  async function loadItem() {
    const data = await getFoodItemById(db, parseInt(id!, 10));
    setItem(data);
  }

  async function handleStatusChange(status: 'consumed' | 'discarded') {
    const label = status === 'consumed' ? '已吃完' : '已丢弃';
    Alert.alert(`标记为${label}`, `确定将「${item?.name}」标记为${label}吗？`, [
      { text: '取消', style: 'cancel' },
      { text: '确定', onPress: async () => { await updateFoodItemStatus(db, parseInt(id!, 10), status); router.back(); } },
    ]);
  }

  async function handleDelete() {
    Alert.alert('确认删除', '删除后不可恢复，确定要删除吗？', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: async () => { await deleteFoodItem(db, parseInt(id!, 10)); router.back(); } },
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
          <Text style={[styles.badgeText, { color: freshnessColor }]}>{daysLeftText(item.daysLeft)}</Text>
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
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e3f2fd' }]} onPress={() => router.push({ pathname: '/add-item', params: { editId: id } })}>
          <Ionicons name="create-outline" size={20} color={Colors.primary} />
          <Text style={[styles.actionText, { color: Colors.primary }]}>编辑</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.successLight }]} onPress={() => handleStatusChange('consumed')}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.success} />
          <Text style={[styles.actionText, { color: Colors.success }]}>已吃完</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.warningLight }]} onPress={() => handleStatusChange('discarded')}>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { alignItems: 'center', paddingVertical: 24 },
  icon: { fontSize: 48 },
  name: { fontSize: 22, fontWeight: '700', color: Colors.text, marginTop: 8 },
  badge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, marginTop: 8 },
  badgeText: { fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: Colors.card, marginHorizontal: 16, borderRadius: 12, padding: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.background },
  detailLabel: { fontSize: 14, color: Colors.textSecondary },
  detailValue: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 20 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 10, gap: 6 },
  actionText: { fontSize: 14, fontWeight: '600' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 40, gap: 4 },
  deleteText: { fontSize: 14, color: Colors.danger },
});
