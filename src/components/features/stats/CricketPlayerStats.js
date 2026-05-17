import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function CricketPlayerStats({ stats }) {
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
            <Text style={styles.sportTag}>🏏 Cricket Player</Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <View style={styles.quickStatCard}>
          <Icon name="award" size={24} color="#ef4444" style={styles.icon} />
          <Text style={styles.quickStatValue}>
            {stats.cricketMatchesPlayed ?? stats.matchesPlayed ?? 0}
          </Text>
          <Text style={styles.quickStatLabel}>Cricket Matches</Text>
        </View>
        <View style={styles.quickStatCard}>
          <Icon name="trending-up" size={24} color="#ef4444" style={styles.icon} />
          <Text style={styles.quickStatValue}>{stats.totalRuns || 0}</Text>
          <Text style={styles.quickStatLabel}>Runs</Text>
        </View>
        <View style={styles.quickStatCard}>
          <Icon name="crosshair" size={24} color="#ef4444" style={styles.icon} />
          <Text style={styles.quickStatValue}>{stats.wicketsTaken ?? 0}</Text>
          <Text style={styles.quickStatLabel}>Wickets</Text>
        </View>
        <View style={styles.quickStatCard}>
          <Icon name="star" size={24} color="#ef4444" style={styles.icon} />
          <Text style={styles.quickStatValue}>{stats.pomCount || 0}</Text>
          <Text style={styles.quickStatLabel}>Man of Match</Text>
        </View>
      </View>

      {/* Batting */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="trending-up" size={20} color="white" />
          <Text style={styles.cardHeaderText}>Batting Statistics</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Runs" value={stats.runsScored ?? stats.totalRuns ?? 0} highlight />
          <StatItem label="Balls Faced" value={stats.ballsFaced ?? 0} />
          <StatItem label="Strike Rate" value={typeof stats.strikeRate === 'number' ? stats.strikeRate.toFixed(2) : "0.00"} />
          <StatItem label="Highest" value={stats.highestScore ?? 0} />
          <StatItem label="Fours" value={stats.fours ?? 0} />
          <StatItem label="Sixes" value={stats.sixes ?? 0} />
          <StatItem label="Not Outs" value={stats.notOuts ?? 0} />
          <StatItem label="Average" value={typeof stats.average === 'number' ? stats.average.toFixed(2) : "0.00"} />
        </View>
      </View>

      {/* Bowling */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="crosshair" size={20} color="white" />
          <Text style={styles.cardHeaderText}>Bowling Statistics</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Wickets" value={stats.wicketsTaken ?? 0} highlight />
          <StatItem label="Balls Bowled" value={stats.ballsBowled ?? 0} />
          <StatItem label="Runs Conceded" value={stats.runsConceded ?? 0} />
          <StatItem label="Economy" value={typeof stats.economy === 'number' ? stats.economy.toFixed(2) : "0.00"} />
          <StatItem label="Bowling Avg" value={typeof stats.bowlingAverage === 'number' ? stats.bowlingAverage.toFixed(2) : "0.00"} />
          <StatItem label="Best Bowling" value={stats.bestBowling ?? "0/0"} />
          <StatItem label="Catches" value={stats.catches ?? 0} />
        </View>
      </View>

      {/* Cross-sport note */}
      {stats.futsalMatchesPlayed > 0 && (
        <View style={styles.crossSportNote}>
          <Text style={styles.crossSportText}>
            ⚽ This player has also played <Text style={styles.boldText}>{stats.futsalMatchesPlayed}</Text> futsal match
            {stats.futsalMatchesPlayed !== 1 ? "es" : ""}. Switch to Futsal in the
            sport selector to see those stats.
          </Text>
        </View>
      )}
    </View>
  );
}

function StatItem({ label, value, highlight }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, highlight && styles.statValueHighlight]}>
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
    backgroundColor: '#ef4444', // gradient base red-500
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
    color: '#fee2e2', // red-100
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
  icon: {
    marginBottom: 8,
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
  cardHeader: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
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
    color: '#ef4444',
  },
  crossSportNote: {
    backgroundColor: '#ecfdf5', // emerald-50
    borderColor: '#a7f3d0', // emerald-200
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  crossSportText: {
    fontSize: 14,
    color: '#047857', // emerald-700
  },
  boldText: {
    fontWeight: 'bold',
  },
});
