import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function TugOfWarPlayerStats({ stats }) {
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
            <Text style={styles.sportTag}>🪢 Tug of War Player</Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <QuickStat
          icon={<Icon name="users" size={24} color="#d97706" />}
          value={stats.tugOfWarMatchesPlayed ?? stats.matchesPlayed ?? 0}
          label="Matches"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>🏆</Text>}
          value={stats.assists || 0}
          label="Matches Won"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>🪢</Text>}
          value={stats.goals || 0}
          label="Rounds Won"
        />
        <QuickStat
          icon={<Icon name="award" size={24} color="#f59e0b" />}
          value={stats.pomCount || 0}
          label="Man of Match"
        />
      </View>

      {/* Team Performance */}
      <View style={styles.card}>
        <View style={styles.cardHeaderAmber}>
          <Text style={styles.emojiHeader}>🪢</Text>
          <Text style={styles.cardHeaderText}>Performance</Text>
        </View>
        <View style={styles.grid}>
          <StatItem
            label="Matches Played"
            value={stats.tugOfWarMatchesPlayed ?? stats.matchesPlayed ?? 0}
          />
          <StatItem label="Matches Won" value={stats.assists || 0} highlight />
          <StatItem label="Matches Lost" value={stats.futsalFouls || 0} warn />
          <StatItem label="Rounds Won" value={stats.goals || 0} highlight />
          <StatItem
            label="Win Rate"
            value={
              (stats.tugOfWarMatchesPlayed ?? stats.matchesPlayed ?? 0) > 0
                ? `${Math.round(
                    ((stats.assists || 0) /
                      (stats.tugOfWarMatchesPlayed ?? stats.matchesPlayed)) *
                      100
                  )}%`
                : "—"
            }
          />
          <StatItem
            label="Man of Match"
            value={stats.pomCount || 0}
            highlight
          />
        </View>
      </View>

      {/* Note: team sport */}
      <View style={styles.noteAmber}>
        <Text style={styles.noteAmberText}>
          🪢 Tug of War is a team sport. Individual stats reflect participation
          and team outcomes. Switch sports using the selector above to view stats
          for other sports.
        </Text>
      </View>

      {/* Cross-sport note */}
      {(stats.cricketMatchesPlayed > 0 || stats.futsalMatchesPlayed > 0) && (
        <View style={styles.crossSportNote}>
          <Text style={styles.crossSportText}>
            This player also plays other sports. Use the sport selector to switch
            views.
          </Text>
        </View>
      )}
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
    backgroundColor: '#d97706', // amber-600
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
    color: '#fef3c7', // amber-100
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
  cardHeaderAmber: {
    backgroundColor: '#d97706', // amber-600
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
    color: '#d97706', // amber-600
  },
  statValueWarn: {
    color: '#ea580c', // orange-600
  },
  noteAmber: {
    backgroundColor: '#fffbeb', // amber-50
    borderColor: '#fde68a', // amber-200
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  noteAmberText: {
    fontSize: 14,
    color: '#b45309', // amber-700
  },
  crossSportNote: {
    backgroundColor: '#f8fafc', // slate-50
    borderColor: '#e2e8f0', // slate-200
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  crossSportText: {
    fontSize: 14,
    color: '#475569', // slate-600
  },
});
