import React, { useCallback, useState } from 'react';
import { View, FlatList, TextInput, StyleSheet, Alert, TouchableOpacity, Text } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useDatabase } from '../../database/provider';
import { getActiveFoodItems, updateFoodItemStatus, deleteFoodItem, FoodItemWithCategory } from '../../database/foodItems';
import { getAllCategories, Category } from '../../database/categories';
import { FoodItemRow } from '../../components/FoodItemRow';
import { CategoryFilterBar } from '../../components/CategoryFilterBar';
import { EmptyState } from '../../components/EmptyState';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';

export default function InventoryScreen() {
  const db = useDatabase();
  const router = useRouter();
  const [items, setItems] = useState<FoodItemWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [search, selectedCategory])
  );

  async function loadData() {
    const [itemsData, catsData] = await Promise.all([
      getActiveFoodItems(db, search || undefined, selectedCategory ?? undefined),
      getAllCategories(db),
    ]);
    setItems(itemsData);
    setCategories(catsData);
  }

  async function handleConsume(id: number) {
    await updateFoodItemStatus(db, id, 'consumed');
    loadData();
  }

  async function handleDiscard(id: number) {
    await updateFoodItemStatus(db, id, 'discarded');
    loadData();
  }

  async function handleDelete(id: number) {
    Alert.alert('确认删除', '删除后不可恢复，确定要删除吗？', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: async () => { await deleteFoodItem(db, id); loadData(); } },
    ]);
  }

  function renderItem({ item }: { item: FoodItemWithCategory }) {
    return (
      <View>
        <FoodItemRow item={item} onPress={(id) => router.push(`/item/${id}`)} />
        <View style={styles.quickActions}>
          <TouchableOpacity style={[styles.quickBtn, { backgroundColor: Colors.successLight }]} onPress={() => handleConsume(item.id)}>
            <Ionicons name="checkmark-circle-outline" size={14} color={Colors.success} />
            <Text style={[styles.quickBtnText, { color: Colors.success }]}>吃完</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickBtn, { backgroundColor: Colors.warningLight }]} onPress={() => handleDiscard(item.id)}>
            <Ionicons name="trash-outline" size={14} color={Colors.warning} />
            <Text style={[styles.quickBtnText, { color: Colors.warning }]}>丢弃</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickBtn, { backgroundColor: Colors.dangerLight }]} onPress={() => handleDelete(item.id)}>
            <Ionicons name="close-circle-outline" size={14} color={Colors.danger} />
            <Text style={[styles.quickBtnText, { color: Colors.danger }]}>删除</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={Colors.textSecondary} />
        <TextInput
          style={styles.searchInput} value={search} onChangeText={setSearch}
          placeholder="搜索食材..." placeholderTextColor={Colors.textSecondary}
        />
      </View>
      <CategoryFilterBar categories={categories} selectedId={selectedCategory} onSelect={setSelectedCategory} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        renderItem={renderItem}
        ListEmptyComponent={<EmptyState icon="📦" title="暂无库存" subtitle="点击右下角按钮添加食材" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card,
    margin: 16, marginBottom: 0, borderRadius: 10, paddingHorizontal: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 15, color: Colors.text },
  list: { padding: 16 },
  quickActions: { flexDirection: 'row', gap: 6, marginBottom: 12, marginTop: -4, paddingHorizontal: 4 },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  quickBtnText: { fontSize: 12, fontWeight: '500' },
});
