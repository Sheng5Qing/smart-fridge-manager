import React from 'react';
import { Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Colors } from '../constants/colors';
import { Category } from '../database/categories';

interface CategoryPickerProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function CategoryPicker({ categories, selectedId, onSelect }: CategoryPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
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
  container: { gap: 8, paddingVertical: 4 },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, gap: 4,
  },
  chipSelected: { backgroundColor: '#e3f2fd', borderColor: Colors.primary },
  icon: { fontSize: 16 },
  label: { fontSize: 13, color: Colors.textSecondary },
  labelSelected: { color: Colors.primary, fontWeight: '600' },
});
