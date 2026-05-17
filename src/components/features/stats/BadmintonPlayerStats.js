import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function BadmintonPlayerStats({ stats }) {
  if (!stats) return null;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{stats.playerName?.charAt(0) || "P"}</Text>
          </View>
          <View>
            <Text style={styles.playerName}>{stats.playerName}</Text>
            <Text style={styles.sportTag}>🏸 Badminton Player</Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <QuickStat
          icon={<Icon name="award" size={24} color="#8b5cf6" />}
          value={stats.matchesPlayed ?? 0}
          label="Matches"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>🏸</Text>}
          value={stats.goals || 0}
          label="Points"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>💥</Text>}
          value={stats.assists || 0}
          label="Smashes+Aces"
        />
        <QuickStat
          icon={<Icon name="award" size={24} color="#f59e0b" />}
          value={stats.pomCount || 0}
          label="Man of Match"
        />
      </View>

      {/* Performance */}
      <View style={styles.card}>
        <View style={styles.cardHeaderViolet}>
          <Text style={styles.emojiHeader}>🏸</Text>
          <Text style={styles.cardHeaderText}>Performance</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Points Scored" value={stats.goals || 0} highlight />
          <StatItem label="Smashes + Aces" value={stats.assists || 0} />
        </View>
      </View>

      {/* Faults */}
      <View style={styles.card}>
        <View style={styles.cardHeaderOrange}>
          <Icon name="alert-triangle" size={20} color="white" />
          <Text style={styles.cardHeaderText}>Faults</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Faults (Net/Foot)" value={stats.futsalFouls || 0} warn />
          <StatItem label="Out Shots" value={stats.yellowCards || 0} />
        </View>
      </View>
    </View>
  );
}

function QuickStat({ icon, value, label }) {
  return (
    <View style={styles.quickStatCard}>
      <View style={styles.iconContainer}>{icon}</View>
      <Text style={styles.quickStatValue}>{value}</Text>
      <Text style={styles.quickStatLabel}>{label}</Text>
    </View>
  );
}

function StatItem({ label, value, highlight, warn }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[
          styles.statValue,
          highlight && styles.statValueHighlight,
          warn && styles.statValueWarn,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: '#8b5cf6', // violet-500
    borderRadius: 8,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  playerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  sportTag: {
    color: '#ede9fe', // violet-100
    fontSize: 14,
    marginTop: 4,
  },
  quickStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  quickStatCard: {
    width: '47%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    marginRight: '2%',
    marginLeft: '1%',
    marginBottom: 12,
  },
  iconContainer: {
    marginBottom: 8,
    alignItems: 'center',
  },
  emojiIcon: {
    fontSize: 24,
  },
  quickStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 4,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeaderViolet: {
    backgroundColor: '#8b5cf6', // violet-500
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderOrange: {
    backgroundColor: '#f97316', // orange-500
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emojiHeader: {
    fontSize: 20,
  },
  cardHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 24,
  },
  statItem: {
    width: '45%',
    marginBottom: 16,
    marginRight: '5%',
  },
  statLabel: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statValueHighlight: {
    color: '#7c3aed', // violet-600
  },
  statValueWarn: {
    color: '#ea580c', // orange-600
  },
});
