import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function ChessPlayerStats({ stats }) {
  if (!stats) return null;

  const matchesPlayed = stats.chessMatchesPlayed ?? stats.matchesPlayed ?? 0;
  const winRate = matchesPlayed > 0
    ? Math.round(((stats.goals || 0) / matchesPlayed) * 100)
    : 0;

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
            <Text style={styles.sportTag}>♟️ Chess Player</Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <QuickStat
          icon={<Icon name="award" size={24} color="#475569" />}
          value={matchesPlayed}
          label="Matches"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>👑</Text>}
          value={stats.goals || 0}
          label="Wins"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>⚔️</Text>}
          value={stats.assists || 0}
          label="Checks"
        />
        <QuickStat
          icon={<Icon name="award" size={24} color="#eab308" />}
          value={stats.pomCount || 0}
          label="Man of Match"
        />
      </View>

      {/* Performance */}
      <View style={styles.card}>
        <View style={styles.cardHeaderSlate}>
          <Text style={styles.emojiHeader}>♟️</Text>
          <Text style={styles.cardHeaderText}>Performance</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Wins" value={stats.goals || 0} highlight />
          <StatItem label="Checks" value={stats.assists || 0} />
          <StatItem label="Win Rate" value={`${winRate}%`} />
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

function StatItem({ label, value, highlight }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[
          styles.statValue,
          highlight && styles.statValueHighlight,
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
    backgroundColor: '#334155', // slate-700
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
    color: '#cbd5e1', // slate-300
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
  cardHeaderSlate: {
    backgroundColor: '#334155', // slate-700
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
    color: '#334155', // slate-700
  },
});
