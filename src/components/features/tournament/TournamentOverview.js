import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function TournamentOverview({ overview }) {
  return (
    <View style={styles.container}>
      {/* Stats Cards */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total Teams</Text>
          <Text style={styles.statValue}>{overview?.teams ?? 0}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>PlayerType</Text>
          <Text style={styles.statValueText}>{(overview?.playerType || '').toUpperCase()}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>StartDate</Text>
          <Text style={styles.statValueText}>{overview?.startDate || '-'}</Text>
        </View>
      </View>

      {/* Top 3 Teams */}
      <View style={styles.topContainer}>
        <Text style={styles.sectionTitle}>Top 3</Text>
        <View style={styles.topListWrapper}>
          {overview?.top && overview.top.length > 0 ? (
            overview.top.map((team, index) => (
              <View
                key={team.rank || index}
                style={styles.teamRow}
              >
                <View style={styles.teamInfo}>
                  <Text style={styles.rankText}>{team.rank}.</Text>
                  <Text style={styles.teamName}>{team.name}</Text>
                </View>
                <Text style={styles.pointsText}>({team.points} pts)</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No Teams Found</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f3f4f6', // gray-100
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statLabel: {
    fontSize: 12, // reduced slightly to fit 3 columns
    fontWeight: '600',
    color: '#6b7280', // gray-500 equivalent
    marginBottom: 4,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statValueText: {
    fontSize: 14, // Adjusted for strings like "StartDate"
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
  },
  topContainer: {
    backgroundColor: '#f3f4f6', // gray-100
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1f2937',
  },
  topListWrapper: {
    borderWidth: 1,
    borderColor: '#dc2626', // red-600
    borderRadius: 12,
    backgroundColor: 'white', // shadows simulated by border and bg
    overflow: 'hidden',
  },
  teamRow: {
    backgroundColor: '#f9fafb', // gray-50
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  teamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc2626', // red-600
    marginRight: 12,
  },
  teamName: {
    fontWeight: '600',
    fontSize: 16,
    color: '#1f2937',
  },
  pointsText: {
    fontWeight: 'bold',
    color: '#dc2626', // red-600
    fontSize: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#4b5563',
    padding: 24,
    fontSize: 16,
  },
});
