import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors } from '../constants/colors';
import { FoodItemWithCategory } from '../database/foodItems';
import { daysLeftText, getFreshnessLevel } from '../utils/dateHelpers';

interface FoodItemRowProps {
  item: FoodItemWithCategory;
  onPress: (id: number) => void;
}

const FRESHNESS_COLORS = {
  fresh: { text: Colors.success, bg: Colors.successLight },
  warning: { text: Colors.warning, bg: Colors.warningLight },
  danger: { text: Colors.danger, bg: Colors.dangerLight },
};

export function FoodItemRow({ item, onPress }: FoodItemRowProps) {
  const level = getFreshnessLevel(item.daysLeft);
  const colors = FRESHNESS_COLORS[level];

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(item.id)} activeOpacity={0.7}>
      <Text style={styles.icon}>{item.categoryIcon}</Text>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.meta}>
          {item.categoryName}{item.quantity ? ` · ${item.quantity}` : ''}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: colors.bg }]}>
        <Text style={[styles.badgeText, { color: colors.text }]}>
          {daysLeftText(item.daysLeft)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: 12, padding: 14, marginBottom: 8 },
  icon: { fontSize: 28, marginRight: 12 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
