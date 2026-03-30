import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useDatabase } from '../../database/provider';
import { getMonthlyWasteStats, getCategoryDistribution } from '../../database/foodItems';
import { EmptyState } from '../../components/EmptyState';
import { Colors } from '../../constants/colors';

const CHART_WIDTH = Dimensions.get('window').width - 32;
const PIE_COLORS = ['#1976d2', '#42a5f5', '#4caf50', '#ff9800', '#e91e63', '#9c27b0', '#00bcd4', '#ff5722', '#795548'];

export default function StatsScreen() {
  const db = useDatabase();
  const [monthlyData, setMonthlyData] = useState<{ month: string; count: number }[]>([]);
  const [categoryData, setCategoryData] = useState<{ name: string; icon: string; count: number }[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [monthly, category] = await Promise.all([
      getMonthlyWasteStats(db),
      getCategoryDistribution(db),
    ]);
    setMonthlyData(monthly);
    setCategoryData(category);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>过期/丢弃趋势（近12个月）</Text>
      {monthlyData.length > 0 ? (
        <View style={styles.chartCard}>
          <LineChart
            data={{
              labels: monthlyData.map(d => d.month.slice(5)),
              datasets: [{ data: monthlyData.map(d => d.count) }],
            }}
            width={CHART_WIDTH - 32}
            height={200}
            chartConfig={{
              backgroundColor: Colors.card,
              backgroundGradientFrom: Colors.card,
              backgroundGradientTo: Colors.card,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
              labelColor: () => Colors.textSecondary,
              propsForDots: { r: '4', strokeWidth: '2', stroke: Colors.primary },
            }}
            bezier
            style={styles.chart}
          />
        </View>
      ) : (
        <EmptyState icon="📈" title="暂无趋势数据" subtitle="标记食材为已吃完或丢弃后开始统计" />
      )}

      <Text style={styles.sectionTitle}>当前库存分类占比</Text>
      {categoryData.length > 0 ? (
        <View style={styles.chartCard}>
          <PieChart
            data={categoryData.map((d, i) => ({
              name: `${d.icon} ${d.name}`,
              population: d.count,
              color: PIE_COLORS[i % PIE_COLORS.length],
              legendFontColor: Colors.text,
              legendFontSize: 13,
            }))}
            width={CHART_WIDTH - 32}
            height={200}
            chartConfig={{ color: () => Colors.primary }}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="0"
          />
        </View>
      ) : (
        <EmptyState icon="📊" title="暂无库存数据" subtitle="开始添加食材吧" />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 12, marginTop: 8 },
  chartCard: { backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 20, alignItems: 'center' },
  chart: { borderRadius: 8 },
});
