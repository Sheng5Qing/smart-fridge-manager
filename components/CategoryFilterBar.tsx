import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { Category } from '../database/categories';

interface CategoryFilterBarProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export function CategoryFilterBar({ categories, selectedId, onSelect }: CategoryFilterBarProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      <TouchableOpacity
        style={[styles.chip, selectedId === null && styles.chipSelected]}
        onPress={() => onSelect(null)}
      >
        <Text style={[styles.label, selectedId === null && styles.labelSelected]}>全部</Text>
      </TouchableOpacity>
      {categories.map((cat) => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.chip, selectedId === cat.id && styles.chipSelected]}
          onPress={() => onSelect(cat.id)}
        >
          <Text style={styles.icon}>{cat.icon}</Text>
          <Text style={[styles.label, selectedId === cat.id && styles.labelSelected]}>
            {cat.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 16, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, gap: 4,
  },
  chipSelected: { backgroundColor: '#e3f2fd', borderColor: Colors.primary },
  icon: { fontSize: 14 },
  label: { fontSize: 13, color: Colors.textSecondary },
  labelSelected: { color: Colors.primary, fontWeight: '600' },
});
