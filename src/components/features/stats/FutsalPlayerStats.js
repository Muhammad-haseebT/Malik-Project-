import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function FutsalPlayerStats({ stats }) {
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
            <Text style={styles.sportTag}>⚽ Futsal Player</Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <QuickStat
          icon={<Icon name="award" size={24} color="#10b981" />}
          value={stats.futsalMatchesPlayed ?? stats.matchesPlayed ?? 0}
          label="Futsal Matches"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>⚽</Text>}
          value={stats.goals || 0}
          label="Goals"
        />
        <QuickStat
          icon={<Text style={styles.emojiIcon}>🤝</Text>}
          value={stats.assists || 0}
          label="Assists"
        />
        <QuickStat
          icon={<Icon name="award" size={24} color="#f59e0b" />}
          value={stats.pomCount || 0}
          label="Man of Match"
        />
      </View>

      {/* Scoring */}
      <View style={styles.card}>
        <View style={styles.cardHeaderEmerald}>
          <Text style={styles.emojiHeader}>⚽</Text>
          <Text style={styles.cardHeaderText}>Scoring</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Goals" value={stats.goals || 0} highlight />
          <StatItem label="Assists" value={stats.assists || 0} />
          <StatItem
            label="G+A"
            value={(stats.goals || 0) + (stats.assists || 0)}
          />
        </View>
      </View>

      {/* Discipline */}
      <View style={styles.card}>
        <View style={styles.cardHeaderOrange}>
          <Icon name="alert-triangle" size={20} color="white" />
          <Text style={styles.cardHeaderText}>Discipline</Text>
        </View>
        <View style={styles.grid}>
          <StatItem label="Fouls" value={stats.futsalFouls || 0} />
          <StatItem label="🟨 Yellows" value={stats.yellowCards || 0} warn />
          <StatItem label="🟥 Reds" value={stats.redCards || 0} danger />
        </View>
      </View>

      {/* Cross-sport note */}
      {stats.cricketMatchesPlayed > 0 && (
        <View style={styles.crossSportNote}>
          <Text style={styles.crossSportText}>
            🏏 This player has also played <Text style={styles.boldText}>{stats.cricketMatchesPlayed}</Text> cricket match
            {stats.cricketMatchesPlayed !== 1 ? "es" : ""}. Switch to Cricket in
            the sport selector to see those stats.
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

function StatItem({ label, value, highlight, warn, danger }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[
          styles.statValue,
          highlight && styles.statValueHighlight,
          warn && styles.statValueWarn,
          danger && styles.statValueDanger,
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
    backgroundColor: '#10b981', // emerald-500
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
    color: '#d1fae5', // emerald-100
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
  cardHeaderEmerald: {
    backgroundColor: '#10b981', // emerald-500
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
    width: '30%',
    marginBottom: 16,
    marginRight: '2%',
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
    color: '#059669', // emerald-600
  },
  statValueWarn: {
    color: '#ca8a04', // yellow-600
  },
  statValueDanger: {
    color: '#dc2626', // red-600
  },
  crossSportNote: {
    backgroundColor: '#eff6ff', // blue-50
    borderColor: '#bfdbfe', // blue-200
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  crossSportText: {
    fontSize: 14,
    color: '#1d4ed8', // blue-700
  },
  boldText: {
    fontWeight: 'bold',
  },
});
