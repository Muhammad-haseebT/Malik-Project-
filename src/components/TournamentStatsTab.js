import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome5'; // Using FontAwesome5 for Trophy, etc.
import { getTournamentStats } from '../api/statsApi';
import LoadingSpinner from './LoadingSpinner';

const TournamentStatsTab = ({ tournamentId, sport = 'cricket' }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (tournamentId) {
        try {
          setLoading(true);
          const tournamentStats = await getTournamentStats(tournamentId);
          setStats(tournamentStats);
        } catch (err) {
          console.error('Error fetching tournament stats:', err);
          setError('Failed to load tournament statistics');
        } finally {
          setLoading(false);
        }
      }
    };
    fetchStats();
  }, [tournamentId]);

  const RankBadge = ({ rank }) => {
    let backgroundColor = '#e5e7eb';
    let color = '#374151';

    if (rank === 1) {
      backgroundColor = '#f59e0b';
      color = 'white';
    } // yellow-500
    else if (rank === 2) {
      backgroundColor = '#9ca3af';
      color = 'white';
    } // gray-400
    else if (rank === 3) {
      backgroundColor = '#fb923c';
      color = 'white';
    } // orange-400

    return (
      <View style={[styles.rankBadge, { backgroundColor }]}>
        <Text style={{ color, fontWeight: 'bold', fontSize: 12 }}>{rank}</Text>
      </View>
    );
  };

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!stats) {
    return (
      <View style={styles.noDataContainer}>
        <Icon name="trophy" size={48} color="#d1d5db" />
        <Text style={styles.noDataTitle}>No Stats Available</Text>
        <Text style={styles.noDataText}>
          Statistics for this tournament are not available yet
        </Text>
      </View>
    );
  }

  if (sport.toLowerCase() !== 'cricket') {
    return (
      <View style={styles.noDataContainer}>
        <Text style={{ fontSize: 48 }}>🏃‍♂️</Text>
        <Text style={styles.noDataTitle}>Coming Soon!</Text>
        <Text style={styles.noDataText}>
          Stats for {sport} tournaments will be available soon
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Man of the Tournament */}
      <View style={styles.highlightCard}>
        <View style={styles.highlightHeader}>
          <Icon name="crown" size={24} color="white" />
          <Text style={styles.highlightTitle}>Man of the Tournament</Text>
        </View>
        <Text style={styles.highlightName}>{stats.manOfTournamentName}</Text>
        <Text style={styles.highlightSub}>Outstanding Performance</Text>
      </View>

      {/* Top Performers Grid */}
      <View style={styles.performerGrid}>
        {/* Best Batsman */}
        <View style={styles.performerCard}>
          <View style={styles.performerHeader}>
            <Icon name="chart-line" size={16} color="#ef4444" />
            <Text style={styles.performerTitle}>Best Batsman</Text>
          </View>
          <Text style={styles.performerName}>{stats.bestBatsmanName}</Text>
          <Text style={styles.performerStat}>{stats.bestBatsmanRuns} runs</Text>
        </View>

        {/* Best Bowler */}
        <View style={styles.performerCard}>
          <View style={styles.performerHeader}>
            <Icon name="bullseye" size={16} color="#ef4444" />
            <Text style={styles.performerTitle}>Best Bowler</Text>
          </View>
          <Text style={styles.performerName}>{stats.bestBowlerName}</Text>
          <Text style={styles.performerStat}>
            {stats.bestBowlerWickets} wickets
          </Text>
        </View>

        {/* Highest Scorer */}
        <View style={styles.performerCard}>
          <View style={styles.performerHeader}>
            <Icon name="award" size={16} color="#ef4444" />
            <Text style={styles.performerTitle}>Highest Score</Text>
          </View>
          <Text style={styles.performerName}>{stats.highestScorerName}</Text>
          <Text style={styles.performerStat}>{stats.highestRuns} runs</Text>
        </View>
      </View>

      {/* Top Batsmen Table */}
      {stats.topBatsmen && stats.topBatsmen.length > 0 && (
        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Icon name="chart-line" size={18} color="white" />
            <Text style={styles.tableTitle}>Top Batsmen</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={styles.tableRowHeader}>
                <Text style={[styles.headerCell, styles.rankCell]}>Rank</Text>
                <Text style={[styles.headerCell, styles.playerCell]}>
                  Player
                </Text>
                <Text style={styles.headerCell}>Runs</Text>
                <Text style={styles.headerCell}>Balls</Text>
                <Text style={styles.headerCell}>4s</Text>
                <Text style={styles.headerCell}>6s</Text>
                <Text style={styles.headerCell}>POM</Text>
              </View>
              {stats.topBatsmen.map((player, index) => (
                <View key={player.playerId} style={styles.tableRow}>
                  <View style={[styles.cell, styles.rankCell]}>
                    <RankBadge rank={index + 1} />
                  </View>
                  <Text style={[styles.cell, styles.playerCell]}>
                    {player.playerName}
                  </Text>
                  <Text
                    style={[
                      styles.cell,
                      { color: '#ef4444', fontWeight: 'bold' },
                    ]}
                  >
                    {player.runs}
                  </Text>
                  <Text style={styles.cell}>{player.ballsFaced}</Text>
                  <Text style={styles.cell}>{player.fours}</Text>
                  <Text style={styles.cell}>{player.sixes}</Text>
                  <View style={[styles.cell]}>
                    <View style={styles.pomBadge}>
                      <Text style={styles.pomText}>{player.pomCount}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Top Bowlers Table */}
      {stats.topBowlers && stats.topBowlers.length > 0 && (
        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Icon name="bullseye" size={18} color="white" />
            <Text style={styles.tableTitle}>Top Bowlers</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={styles.tableRowHeader}>
                <Text style={[styles.headerCell, styles.rankCell]}>Rank</Text>
                <Text style={[styles.headerCell, styles.playerCell]}>
                  Player
                </Text>
                <Text style={styles.headerCell}>Wickets</Text>
                <Text style={styles.headerCell}>Runs</Text>
                <Text style={styles.headerCell}>Balls</Text>
                <Text style={styles.headerCell}>Econ</Text>
                <Text style={styles.headerCell}>POM</Text>
              </View>
              {stats.topBowlers.map((player, index) => (
                <View key={player.playerId} style={styles.tableRow}>
                  <View style={[styles.cell, styles.rankCell]}>
                    <RankBadge rank={index + 1} />
                  </View>
                  <Text style={[styles.cell, styles.playerCell]}>
                    {player.playerName}
                  </Text>
                  <Text
                    style={[
                      styles.cell,
                      { color: '#ef4444', fontWeight: 'bold' },
                    ]}
                  >
                    {player.wickets}
                  </Text>
                  <Text style={styles.cell}>{player.runsConceded}</Text>
                  <Text style={styles.cell}>{player.ballsBowled}</Text>
                  <Text style={styles.cell}>
                    {player.economy?.toFixed(2) || '0.00'}
                  </Text>
                  <View style={[styles.cell]}>
                    <View style={styles.pomBadge}>
                      <Text style={styles.pomText}>{player.pomCount}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      <View style={{ height: 20 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#b91c1c',
    textAlign: 'center',
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginVertical: 8,
  },
  noDataText: {
    color: '#6b7280',
    textAlign: 'center',
  },
  highlightCard: {
    backgroundColor: '#d97706', // yellow-600 approx
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 4,
  },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  highlightTitle: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 16,
  },
  highlightName: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  highlightSub: {
    color: '#fef3c7',
    marginTop: 4,
  },
  performerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  performerCard: {
    width: '32%', // Approximate for 3 columns
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    elevation: 2,
    marginBottom: 8,
  },
  performerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  performerTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ef4444',
    marginLeft: 4,
  },
  performerName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  performerStat: {
    fontSize: 12,
    color: '#6b7280',
  },
  tableCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ef4444',
    padding: 12,
  },
  tableTitle: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 16,
  },
  tableRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    alignItems: 'center',
  },
  headerCell: {
    padding: 10,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4b5563',
    textAlign: 'center',
    width: 60,
  },
  cell: {
    padding: 10,
    fontSize: 13,
    color: '#374151',
    textAlign: 'center',
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankCell: {
    width: 50,
  },
  playerCell: {
    width: 120,
    textAlign: 'left',
    fontWeight: '600',
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  pomBadge: {
    backgroundColor: '#fef9c3',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'center',
  },
  pomText: {
    color: '#854d0e',
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default TournamentStatsTab;
