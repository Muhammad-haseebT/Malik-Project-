import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getMatchSummary } from "../../../../api/matchApi";

const MatchSummary = ({ matchId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const result = await getMatchSummary(matchId);
        setData(result);
      } catch (error) {
        console.error("Error fetching summary:", error);
      } finally {
        setLoading(false);
      }
    };

    if (matchId) {
      loadData();
    }
  }, [matchId]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.loadingText}>Fetching Match Summary...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No summary data available.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentPadding}>
      {/* Result Header */}
      <View style={styles.resultHeader}>
        <Text style={styles.resultText}>{data.result}</Text>
      </View>

      <View style={styles.content}>
        {/* Scorecards Section */}
        <View style={styles.grid}>
          {/* Team 1 Card */}
          <View style={[styles.teamCard, styles.team1Border]}>
            <View style={styles.teamCardInner}>
              <View>
                <Text style={styles.teamName}>{data.team1Name}</Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreText}>
                    {data.team1Runs}-{data.team1Wickets}
                  </Text>
                  <Text style={styles.oversText}>({data.team1Overs})</Text>
                </View>
              </View>
              <View style={styles.iconBoxRed}>
                <Icon name="target" size={24} color="#dc2626" />
              </View>
            </View>
          </View>

          {/* Team 2 Card */}
          <View style={[styles.teamCard, styles.team2Border]}>
            <View style={styles.teamCardInner}>
              <View>
                <Text style={styles.teamName}>{data.team2Name}</Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreText}>
                    {data.team2Runs}-{data.team2Wickets}
                  </Text>
                  <Text style={styles.oversText}>({data.team2Overs})</Text>
                </View>
              </View>
              <View style={styles.iconBoxGray}>
                <Icon name="target" size={24} color="#9ca3af" />
              </View>
            </View>
          </View>
        </View>

        {/* Man of the Match Section */}
        <View style={styles.momCard}>
          <View style={styles.momInner}>
            <View style={styles.momIconBox}>
              <Icon name="award" size={32} color="#facc15" />
            </View>
            <View style={styles.momTextContainer}>
              <Text style={styles.momLabel}>Player of the Match</Text>
              <Text style={styles.momName}>{data.manOfTheMatch}</Text>
            </View>
          </View>
          <Icon name="user" size={48} color="rgba(255,255,255,0.2)" />
        </View>

        {/* Top Performers */}
        <View style={styles.performersSection}>
          <View style={styles.sectionHeader}>
            <Icon name="disc" size={20} color="#dc2626" />
            <Text style={styles.sectionTitle}>Top Performers</Text>
          </View>

          <View style={styles.performersGrid}>
            {/* Team 1 Performers */}
            <View style={styles.performerCard}>
              <View style={styles.performerTeamHeader}>
                <Text style={styles.performerTeamName}>{data.team1Name}</Text>
              </View>
              <View style={styles.performerContent}>
                <View style={styles.statsGroup}>
                  <Text style={styles.statsLabel}>Top Batsmen</Text>
                  {data.topBatsmen1?.map((p, i) => (
                    <View key={i} style={styles.statRow}>
                      <Text style={styles.statName}>{p.playerName}</Text>
                      <Text style={styles.statValue}>
                        {p.runs} <Text style={styles.statUnit}>runs</Text>
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={styles.statsGroup}>
                  <Text style={styles.statsLabel}>Top Bowlers</Text>
                  {data.topBowlers1?.map((p, i) => (
                    <View key={i} style={styles.statRow}>
                      <Text style={styles.statName}>{p.playerName}</Text>
                      <Text style={styles.statWickets}>
                        {p.wickets}-{p.runsConceded}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* Team 2 Performers */}
            <View style={styles.performerCard}>
              <View style={styles.performerTeamHeader}>
                <Text style={styles.performerTeamName}>{data.team2Name}</Text>
              </View>
              <View style={styles.performerContent}>
                <View style={styles.statsGroup}>
                  <Text style={styles.statsLabel}>Top Batsmen</Text>
                  {data.topBatsmen2?.map((p, i) => (
                    <View key={i} style={styles.statRow}>
                      <Text style={styles.statName}>{p.playerName}</Text>
                      <Text style={styles.statValue}>
                        {p.runs} <Text style={styles.statUnit}>runs</Text>
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={styles.statsGroup}>
                  <Text style={styles.statsLabel}>Top Bowlers</Text>
                  {data.topBowlers2?.map((p, i) => (
                    <View key={i} style={styles.statRow}>
                      <Text style={styles.statName}>{p.playerName}</Text>
                      <Text style={styles.statWickets}>
                        {p.wickets}-{p.runsConceded}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export default MatchSummary;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 256,
  },
  loadingText: {
    marginTop: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  contentPadding: {
    paddingBottom: 40,
  },
  resultHeader: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#dc2626',
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  resultText: {
    color: '#dc2626',
    fontWeight: 'bold',
    fontSize: 18,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  content: {
    paddingHorizontal: 16,
  },
  grid: {
    gap: 16,
  },
  teamCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
    borderLeftWidth: 4,
  },
  team1Border: {
    borderLeftColor: '#dc2626',
  },
  team2Border: {
    borderLeftColor: '#9ca3af',
  },
  teamCardInner: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamName: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  scoreText: {
    fontSize: 30,
    fontWeight: '900',
    color: '#1f2937',
  },
  oversText: {
    color: '#6b7280',
    fontWeight: '500',
    marginLeft: 8,
  },
  iconBoxRed: {
    backgroundColor: '#fef2f2',
    padding: 8,
    borderRadius: 20,
  },
  iconBoxGray: {
    backgroundColor: '#f9fafb',
    padding: 8,
    borderRadius: 20,
  },
  momCard: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
    marginTop: 16,
  },
  momInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  momIconBox: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 12,
    borderRadius: 24,
  },
  momTextContainer: {
    marginLeft: 16,
  },
  momLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: 'bold',
    color: 'rgba(255,255,255,0.8)',
  },
  momName: {
    fontSize: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    color: 'white',
  },
  performersSection: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    color: '#1f2937',
    fontWeight: 'bold',
    fontSize: 18,
    marginLeft: 8,
  },
  performersGrid: {
    gap: 16,
  },
  performerCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  performerTeamHeader: {
    backgroundColor: '#f9fafb',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  performerTeamName: {
    fontWeight: 'bold',
    color: '#374151',
  },
  performerContent: {
    padding: 16,
  },
  statsGroup: {
    marginBottom: 16,
  },
  statsLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#9ca3af',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f9fafb',
  },
  statName: {
    color: '#374151',
    fontWeight: '500',
  },
  statValue: {
    fontWeight: 'bold',
    color: '#111827',
  },
  statUnit: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: 'normal',
  },
  statWickets: {
    fontWeight: 'bold',
    color: '#dc2626',
  },
});
