import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

const CricketPlayerStats = ({ stats }) => {
  const StatCard = ({ title, items, color }) => (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <Text style={[styles.cardTitle, { color }]}>{title}</Text>
      <View style={styles.grid}>
        {items.map((item, index) => (
          <View key={index} style={styles.statItem}>
            <Text style={styles.statValue}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatCard
        title="Batting"
        color="#dc2626"
        items={[
          { label: 'Matches', value: stats.matches || 0 },
          { label: 'Innings', value: stats.innings || 0 },
          { label: 'Runs', value: stats.totalRuns || 0 },
          { label: 'Highest', value: stats.highestScore || 0 },
          { label: 'Average', value: stats.battingAverage?.toFixed(2) || 0 },
          { label: 'Strike Rate', value: stats.strikeRate?.toFixed(2) || 0 },
          { label: '50s', value: stats.fifties || 0 },
          { label: '100s', value: stats.hundreds || 0 },
          { label: '4s', value: stats.fours || 0 },
          { label: '6s', value: stats.sixes || 0 },
        ]}
      />

      <StatCard
        title="Bowling"
        color="#2563eb"
        items={[
          { label: 'Innings', value: stats.bowlingInnings || 0 },
          { label: 'Overs', value: stats.oversBowled || 0 },
          { label: 'Wickets', value: stats.wickets || 0 },
          { label: 'Economy', value: stats.economyRate?.toFixed(2) || 0 },
          { label: 'Best', value: stats.bestBowling || '-' },
          { label: 'Average', value: stats.bowlingAverage?.toFixed(2) || 0 },
          { label: '5 Wkts', value: stats.fiveWickets || 0 },
        ]}
      />

      <StatCard
        title="Fielding"
        color="#16a34a"
        items={[
          { label: 'Catches', value: stats.catches || 0 },
          { label: 'Run Outs', value: stats.runOuts || 0 },
          { label: 'Stumpings', value: stats.stumpings || 0 },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    borderLeftWidth: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    width: '30%', // Approx 3 items per row
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default CricketPlayerStats;
