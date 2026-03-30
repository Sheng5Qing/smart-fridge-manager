import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

interface StatCardProps {
  label: string;
  value: number;
  color: string;
  bgColor: string;
}

export function StatCard({ label, value, color, bgColor }: StatCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: bgColor }]}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  value: { fontSize: 28, fontWeight: '800' },
  label: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
});
