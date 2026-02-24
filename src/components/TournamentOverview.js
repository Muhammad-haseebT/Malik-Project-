import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const TournamentOverview = ({ overview }) => {
  return (
    <View>
      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total Teams</Text>
          <Text style={styles.statValue}>{overview?.teams ?? 0}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>PlayerType</Text>
          <Text style={styles.statValue}>
            {(overview?.playerType || '').toUpperCase()}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>StartDate</Text>
          <Text style={styles.statValue}>{overview?.startDate || '-'}</Text>
        </View>
      </View>

      {/* Top 3 Teams */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Top 3</Text>
        <View style={styles.topTeamsContainer}>
          {overview?.top && overview.top.length > 0 ? (
            overview.top.map((team, index) => (
              <View key={team.rank || index} style={styles.topTeamRow}>
                <View style={styles.rankTeam}>
                  <Text style={styles.rank}>{team.rank}.</Text>
                  <Text style={styles.teamName}>{team.name}</Text>
                </View>
                <Text style={styles.points}>({team.points} pts)</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noData}>No Teams Found</Text>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  sectionContainer: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1f2937',
  },
  topTeamsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dc2626',
    padding: 4,
    elevation: 2,
  },
  topTeamRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  rankTeam: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rank: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#dc2626',
    marginRight: 8,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  points: {
    fontWeight: 'bold',
    color: '#dc2626',
  },
  noData: {
    textAlign: 'center',
    padding: 16,
    color: '#6b7280',
  },
});

export default TournamentOverview;
