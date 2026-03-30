import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useDatabase } from '../database/provider';
import { addFoodItem, getFoodItemById, updateFoodItem } from '../database/foodItems';
import { getAllCategories, Category } from '../database/categories';
import { CategoryPicker } from '../components/CategoryPicker';
import { Colors } from '../constants/colors';
import { formatDate } from '../utils/dateHelpers';

export default function AddItemScreen() {
  const db = useDatabase();
  const router = useRouter();
  const params = useLocalSearchParams<{
    editId?: string;
    prefillName?: string;
    prefillQuantity?: string;
    prefillExpiryDate?: string;
    prefillCategoryName?: string;
    prefillImageUri?: string;
  }>();

  const [name, setName] = useState(params.prefillName ?? '');
  const [quantity, setQuantity] = useState(params.prefillQuantity ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [expiryDate, setExpiryDate] = useState<Date>(
    params.prefillExpiryDate ? new Date(params.prefillExpiryDate) : new Date()
  );
  const [note, setNote] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    loadCategories();
    if (params.editId) loadItem(parseInt(params.editId, 10));
  }, []);

  async function loadCategories() {
    const cats = await getAllCategories(db);
    setCategories(cats);
    if (params.prefillCategoryName) {
      const match = cats.find(c => c.name === params.prefillCategoryName);
      if (match) setCategoryId(match.id);
    }
    if (!categoryId && !params.prefillCategoryName && cats.length > 0) {
      setCategoryId(cats[0].id);
    }
  }

  async function loadItem(id: number) {
    const item = await getFoodItemById(db, id);
    if (item) {
      setName(item.name);
      setQuantity(item.quantity ?? '');
      setCategoryId(item.categoryId);
      setExpiryDate(new Date(item.expiryDate));
      setNote(item.note ?? '');
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('提示', '请输入食材名称');
      return;
    }
    if (!categoryId) {
      Alert.alert('提示', '请选择分类');
      return;
    }
    const data = {
      name: name.trim(),
      quantity: quantity.trim() || undefined,
      categoryId,
      expiryDate: formatDate(expiryDate.toISOString()),
      note: note.trim() || undefined,
      imageUri: params.prefillImageUri || undefined,
    };
    if (params.editId) {
      await updateFoodItem(db, parseInt(params.editId, 10), data);
    } else {
      await addFoodItem(db, data);
    }
    router.back();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>名称 *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="如：牛奶、鸡蛋" placeholderTextColor={Colors.textSecondary} />

        <Text style={styles.label}>规格/数量</Text>
        <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} placeholder="如：250ml、6个" placeholderTextColor={Colors.textSecondary} />

        <Text style={styles.label}>分类 *</Text>
        <CategoryPicker categories={categories} selectedId={categoryId} onSelect={setCategoryId} />

        <Text style={[styles.label, { marginTop: 16 }]}>到期日 *</Text>
        <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateText}>{formatDate(expiryDate.toISOString())}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={expiryDate}
            mode="date"
            display="default"
            onChange={(_, date) => { setShowDatePicker(false); if (date) setExpiryDate(date); }}
          />
        )}

        <Text style={styles.label}>备注</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={note} onChangeText={setNote}
          placeholder="如：开封后3天内食用" placeholderTextColor={Colors.textSecondary}
          multiline numberOfLines={3}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>{params.editId ? '保存修改' : '添加食材'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  form: { padding: 16 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: Colors.card, borderRadius: 10, padding: 12, fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  dateButton: { backgroundColor: Colors.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: Colors.border },
  dateText: { fontSize: 15, color: Colors.text },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  saveText: { color: Colors.card, fontSize: 16, fontWeight: '700' },
});
