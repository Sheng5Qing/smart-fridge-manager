import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, TextInput, Modal,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../database/provider';
import { getAllCategories, addCategory, updateCategory, deleteCategory, Category } from '../../database/categories';
import { getSetting, setSetting } from '../../database/settings';
import { Colors } from '../../constants/colors';

const EMOJI_OPTIONS = ['🥬', '🥛', '🥩', '🍪', '🥤', '🧂', '🍚', '🧊', '📦', '🍎', '🥚', '🧀', '🍕', '🍔', '🌮', '🥗', '🍜', '🍰'];

export default function SettingsScreen() {
  const db = useDatabase();
  const [categories, setCategories] = useState<Category[]>([]);
  const [reminderDays, setReminderDays] = useState('7');
  const [aiProvider, setAiProvider] = useState('dashscope');
  const [apiKey, setApiKey] = useState('');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [apiModel, setApiModel] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📦');

  const PROVIDER_INFO: Record<string, { label: string; defaultEndpoint: string; defaultModel: string; hint: string }> = {
    dashscope: { label: '阿里云百炼', defaultEndpoint: 'dashscope.aliyuncs.com/compatible-mode/v1', defaultModel: 'qwen-vl-max', hint: 'sk-...' },
    mimo: { label: 'MiMo (小米内网)', defaultEndpoint: 'model.mify.ai.srv/v1', defaultModel: 'xiaomi/mimo-v2-omni', hint: 'API Key' },
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  async function loadData() {
    const p = (await getSetting(db, 'ai_provider')) ?? 'dashscope';
    const [cats, days, key, endpoint, model] = await Promise.all([
      getAllCategories(db),
      getSetting(db, 'reminder_days'),
      getSetting(db, `api_key_${p}`),
      getSetting(db, `api_endpoint_${p}`),
      getSetting(db, `api_model_${p}`),
    ]);
    setCategories(cats);
    setReminderDays(days ?? '7');
    setAiProvider(p);
    setApiKey(key ?? '');
    setApiEndpoint(endpoint ?? '');
    setApiModel(model ?? '');
  }

  async function switchProvider(p: string) {
    // Save current provider's key first
    if (apiKey) await setSetting(db, `api_key_${aiProvider}`, apiKey);
    if (apiEndpoint) await setSetting(db, `api_endpoint_${aiProvider}`, apiEndpoint);
    if (apiModel) await setSetting(db, `api_model_${aiProvider}`, apiModel);
    // Switch and load new provider's settings
    setAiProvider(p);
    await setSetting(db, 'ai_provider', p);
    const [key, endpoint, model] = await Promise.all([
      getSetting(db, `api_key_${p}`),
      getSetting(db, `api_endpoint_${p}`),
      getSetting(db, `api_model_${p}`),
    ]);
    setApiKey(key ?? '');
    setApiEndpoint(endpoint ?? '');
    setApiModel(model ?? '');
  }

  async function handleSaveReminder(value: string) {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 1 || num > 30) { Alert.alert('提示', '请输入1-30之间的数字'); return; }
    await setSetting(db, 'reminder_days', String(num));
    setReminderDays(String(num));
  }

  function openAddCategory() { setEditingCategory(null); setCatName(''); setCatIcon('📦'); setModalVisible(true); }

  function openEditCategory(cat: Category) { setEditingCategory(cat); setCatName(cat.name); setCatIcon(cat.icon); setModalVisible(true); }

  async function handleSaveCategory() {
    if (!catName.trim()) { Alert.alert('提示', '请输入分类名称'); return; }
    if (editingCategory) { await updateCategory(db, editingCategory.id, catName.trim(), catIcon); }
    else { await addCategory(db, catName.trim(), catIcon); }
    setModalVisible(false);
    loadData();
  }

  async function handleDeleteCategory(cat: Category) {
    if (cat.isDefault) { Alert.alert('提示', '默认分类不能删除'); return; }
    Alert.alert('确认删除', `删除「${cat.name}」分类？该分类下的食材将移到"其他"`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: async () => { await deleteCategory(db, cat.id); loadData(); } },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>临期提醒</Text>
        <View style={styles.reminderRow}>
          <Text style={styles.reminderLabel}>提前提醒天数</Text>
          <TextInput
            style={styles.reminderInput} value={reminderDays} onChangeText={setReminderDays}
            onBlur={() => handleSaveReminder(reminderDays)} keyboardType="number-pad" maxLength={2}
          />
          <Text style={styles.reminderUnit}>天</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>AI 识别配置</Text>
        <Text style={styles.helpText}>配置 API Key 后，拍照识别将使用 AI 视觉模型</Text>

        <Text style={[styles.label, { marginTop: 8 }]}>AI 提供商</Text>
        <View style={styles.providerRow}>
          {Object.entries(PROVIDER_INFO).map(([key, info]) => (
            <TouchableOpacity
              key={key}
              style={[styles.providerBtn, aiProvider === key && styles.providerBtnActive]}
              onPress={() => switchProvider(key)}
            >
              <Text style={[styles.providerText, aiProvider === key && styles.providerTextActive]}>
                {info.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>API Key *</Text>
        <TextInput
          style={styles.apiInput} value={apiKey} onChangeText={setApiKey}
          onBlur={() => setSetting(db, `api_key_${aiProvider}`, apiKey || '')}
          placeholder={PROVIDER_INFO[aiProvider]?.hint ?? 'API Key'} placeholderTextColor={Colors.textSecondary}
          secureTextEntry
        />
        <Text style={styles.label}>API 地址（可选）</Text>
        <TextInput
          style={styles.apiInput} value={apiEndpoint} onChangeText={setApiEndpoint}
          onBlur={() => setSetting(db, `api_endpoint_${aiProvider}`, apiEndpoint || '')}
          placeholder={`默认：${PROVIDER_INFO[aiProvider]?.defaultEndpoint ?? ''}`} placeholderTextColor={Colors.textSecondary}
        />
        <Text style={styles.label}>模型名称（可选）</Text>
        <TextInput
          style={styles.apiInput} value={apiModel} onChangeText={setApiModel}
          onBlur={() => setSetting(db, `api_model_${aiProvider}`, apiModel || '')}
          placeholder={`默认：${PROVIDER_INFO[aiProvider]?.defaultModel ?? ''}`} placeholderTextColor={Colors.textSecondary}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>分类管理</Text>
          <TouchableOpacity onPress={openAddCategory}>
            <Ionicons name="add-circle-outline" size={24} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        <FlatList
          data={categories} keyExtractor={(item) => item.id.toString()} scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.categoryRow}>
              <Text style={styles.categoryIcon}>{item.icon}</Text>
              <Text style={styles.categoryName}>{item.name}</Text>
              {item.isDefault ? (
                <Text style={styles.defaultBadge}>默认</Text>
              ) : (
                <View style={styles.categoryActions}>
                  <TouchableOpacity onPress={() => openEditCategory(item)}>
                    <Ionicons name="create-outline" size={18} color={Colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteCategory(item)}>
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>关于</Text>
        <Text style={styles.aboutText}>智能冰箱管家 v1.0.0</Text>
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingCategory ? '编辑分类' : '添加分类'}</Text>
            <Text style={styles.label}>图标</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_OPTIONS.map((emoji) => (
                <TouchableOpacity key={emoji} style={[styles.emojiBtn, catIcon === emoji && styles.emojiBtnSelected]} onPress={() => setCatIcon(emoji)}>
                  <Text style={styles.emoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>名称</Text>
            <TextInput style={styles.modalInput} value={catName} onChangeText={setCatName} placeholder="分类名称" placeholderTextColor={Colors.textSecondary} />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveCategory}>
                <Text style={styles.confirmText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 16 },
  section: { backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  reminderRow: { flexDirection: 'row', alignItems: 'center' },
  reminderLabel: { flex: 1, fontSize: 14, color: Colors.text },
  reminderInput: {
    width: 50, textAlign: 'center', backgroundColor: Colors.background, borderRadius: 8,
    padding: 6, fontSize: 16, fontWeight: '700', color: Colors.primary, borderWidth: 1, borderColor: Colors.border,
  },
  reminderUnit: { fontSize: 14, color: Colors.textSecondary, marginLeft: 6 },
  categoryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.background },
  categoryIcon: { fontSize: 22, marginRight: 10 },
  categoryName: { flex: 1, fontSize: 14, color: Colors.text },
  defaultBadge: { fontSize: 11, color: Colors.textSecondary, backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  categoryActions: { flexDirection: 'row', gap: 12 },
  aboutText: { fontSize: 13, color: Colors.textSecondary },
  helpText: { fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  providerRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  providerBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center',
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
  },
  providerBtnActive: { backgroundColor: '#e3f2fd', borderColor: Colors.primary },
  providerText: { fontSize: 13, color: Colors.textSecondary },
  providerTextActive: { color: Colors.primary, fontWeight: '600' },
  apiInput: {
    backgroundColor: Colors.background, borderRadius: 8, padding: 10, fontSize: 14,
    color: Colors.text, borderWidth: 1, borderColor: Colors.border, marginBottom: 8,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: Colors.card, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 8 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiBtn: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  emojiBtnSelected: { backgroundColor: '#e3f2fd', borderWidth: 2, borderColor: Colors.primary },
  emoji: { fontSize: 20 },
  modalInput: { backgroundColor: Colors.background, borderRadius: 10, padding: 12, fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center', backgroundColor: Colors.background },
  cancelText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },
  confirmBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center', backgroundColor: Colors.primary },
  confirmText: { fontSize: 14, color: Colors.card, fontWeight: '600' },
});
