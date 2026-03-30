import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

interface FABProps {
  onManualAdd: () => void;
  onScan: () => void;
}

export function FAB({ onManualAdd, onScan }: FABProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.container}>
      {expanded && (
        <View style={styles.menu}>
          <TouchableOpacity style={styles.menuItem} onPress={() => { setExpanded(false); onScan(); }}>
            <Ionicons name="camera-outline" size={20} color={Colors.card} />
            <Text style={styles.menuText}>拍照识别</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => { setExpanded(false); onManualAdd(); }}>
            <Ionicons name="create-outline" size={20} color={Colors.card} />
            <Text style={styles.menuText}>手动添加</Text>
          </TouchableOpacity>
        </View>
      )}
      <TouchableOpacity style={styles.fab} onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
        <Ionicons name={expanded ? 'close' : 'add'} size={28} color={Colors.card} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', bottom: 20, right: 20, alignItems: 'flex-end' },
  fab: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 4,
  },
  menu: { marginBottom: 12, gap: 8 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, gap: 8,
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3,
  },
  menuText: { color: Colors.card, fontSize: 14, fontWeight: '600' },
});
