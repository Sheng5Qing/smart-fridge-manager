import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { Ionicons } from '@expo/vector-icons';
import { parseOcrText } from '../utils/ocrParser';
import { Colors } from '../constants/colors';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  async function processImage(uri: string) {
    setProcessing(true);
    try {
      const result = await TextRecognition.recognize(uri);
      const text = result.text;
      if (!text.trim()) {
        Alert.alert('识别结果', '未能从图片中识别出文字，请尝试重新拍照或手动录入');
        setProcessing(false);
        return;
      }
      const parsed = parseOcrText(text);
      router.replace({
        pathname: '/add-item',
        params: {
          prefillName: parsed.name ?? '',
          prefillQuantity: parsed.quantity ?? '',
          prefillExpiryDate: parsed.expiryDate ?? '',
          prefillCategoryName: parsed.suggestedCategory ?? '',
          prefillImageUri: uri,
        },
      });
    } catch (error) {
      Alert.alert('识别失败', '处理图片时出错，请重试');
    } finally {
      setProcessing(false);
    }
  }

  async function handleCapture() {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
    if (photo) await processImage(photo.uri);
  }

  async function handlePickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) await processImage(result.assets[0].uri);
  }

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={48} color={Colors.textSecondary} />
        <Text style={styles.permissionText}>需要相机权限来拍照识别食材</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>授权相机</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} ref={cameraRef} facing="back">
        <View style={styles.overlay}>
          <View style={styles.frame} />
          <Text style={styles.hint}>将食材包装对准框内拍照</Text>
        </View>
      </CameraView>
      {processing && (
        <View style={styles.processingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.processingText}>正在识别...</Text>
        </View>
      )}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.albumBtn} onPress={handlePickImage}>
          <Ionicons name="images-outline" size={24} color={Colors.text} />
          <Text style={styles.albumText}>相册</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.captureBtn} onPress={handleCapture} disabled={processing}>
          <View style={styles.captureInner} />
        </TouchableOpacity>
        <View style={{ width: 60 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  frame: { width: 280, height: 200, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', borderRadius: 12 },
  hint: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 16 },
  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  processingText: { color: '#fff', fontSize: 16, marginTop: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 24, backgroundColor: '#000' },
  albumBtn: { alignItems: 'center', width: 60 },
  albumText: { color: Colors.textSecondary, fontSize: 11, marginTop: 4 },
  captureBtn: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  captureInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background, padding: 24 },
  permissionText: { fontSize: 15, color: Colors.text, marginTop: 12, marginBottom: 20, textAlign: 'center' },
  permissionBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  permissionBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
