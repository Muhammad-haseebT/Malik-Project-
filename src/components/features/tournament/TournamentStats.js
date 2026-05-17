import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import LoadingSpinner from "../../common/LoadingSpinner";
import {
  getTournamentStats,
  getTournamentNamesandIds,
} from "../../../api/statsApi";

// Custom Picker Component
function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(item => item.id === value);

  return (
    <>
      <TouchableOpacity 
        style={styles.pickerButton} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? selectedItem.name : placeholder}
        </Text>
        <Icon name="chevron-down" size={20} color="#6b7280" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="x" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.pickerOption}
                  onPress={() => {
                    onValueChange(item.id);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    value === item.id && styles.pickerOptionTextSelected
                  ]}>
                    {item.name}
                  </Text>
                  {value === item.id && (
                    <Icon name="check" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

export default function TournamentStats() {
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState("");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        setLoading(true);
        const response = await getTournamentNamesandIds();

        // Transform tournaments array from [{id: name}] to [{id, name}]
        const transformedTournaments = response.map((item) => {
          const id = Object.keys(item)[0];
          const name = item[id];
          return { id, name };
        });

        setTournaments(transformedTournaments);
      } catch (err) {
        console.error("Error fetching tournaments:", err);
        setError("Failed to load tournaments");
      } finally {
        setLoading(false);
      }
    };

    fetchTournaments();
  }, []);

  const handleTournamentChange = async (tournamentId) => {
    if (!tournamentId) {
      setStats(null);
      setSelectedTournament("");
      return;
    }

    try {
      setStatsLoading(true);
      setSelectedTournament(tournamentId);
      const tournamentStats = await getTournamentStats(tournamentId);
      setStats(tournamentStats);
    } catch (err) {
      console.error("Error fetching tournament stats:", err);
      setError("Failed to load tournament statistics");
    } finally {
      setStatsLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <LoadingSpinner size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Tournament Selector */}
      <View style={styles.selectorCard}>
        <Text style={styles.label}>Select Tournament</Text>
        <CustomPicker
          value={selectedTournament}
          onValueChange={handleTournamentChange}
          items={tournaments}
          placeholder="Choose a tournament..."
        />
      </View>

      {/* Loading State */}
      {statsLoading && (
        <View style={styles.centerContainerSmall}>
          <LoadingSpinner size="medium" />
        </View>
      )}

      {/* No Tournament Selected */}
      {!selectedTournament && !statsLoading && (
        <View style={styles.emptyCard}>
          <Icon name="award" size={64} color="#d1d5db" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>Select a Tournament</Text>
          <Text style={styles.emptySubtitle}>
            Choose a tournament from the dropdown to view detailed statistics
          </Text>
        </View>
      )}

      {/* Tournament Stats Display */}
      {stats && !statsLoading && (
        <View style={styles.statsContainer}>
          {/* Man of the Tournament Card */}
          <View style={styles.motmCard}>
            <View style={styles.motmHeader}>
              <Icon name="award" size={32} color="white" />
              <Text style={styles.motmTitle}>Man of the Tournament</Text>
            </View>
            <Text style={styles.motmName}>{stats.manOfTournamentName}</Text>
            <Text style={styles.motmSubtitle}>Outstanding Performance</Text>
          </View>

          {/* Top Performers Grid */}
          <View style={styles.performersGrid}>
            {/* Best Batsman */}
            <View style={styles.performerCard}>
              <View style={styles.performerHeader}>
                <Icon name="trending-up" size={20} color="#ef4444" />
                <Text style={styles.performerTitle}>Best Batsman</Text>
              </View>
              <Text style={styles.performerName}>{stats.bestBatsmanName}</Text>
              <Text style={styles.performerDetail}>{stats.bestBatsmanRuns} runs</Text>
            </View>

            {/* Best Bowler */}
            <View style={styles.performerCard}>
              <View style={styles.performerHeader}>
                <Icon name="target" size={20} color="#ef4444" />
                <Text style={styles.performerTitle}>Best Bowler</Text>
              </View>
              <Text style={styles.performerName}>{stats.bestBowlerName}</Text>
              <Text style={styles.performerDetail}>{stats.bestBowlerWickets} wickets</Text>
            </View>

            {/* Highest Scorer */}
            <View style={styles.performerCard}>
              <View style={styles.performerHeader}>
                <Icon name="star" size={20} color="#ef4444" />
                <Text style={styles.performerTitle}>Highest Score</Text>
              </View>
              <Text style={styles.performerName}>{stats.highestScorerName}</Text>
              <Text style={styles.performerDetail}>{stats.highestRuns} runs</Text>
            </View>
          </View>

          {/* Top Batsmen Leaderboard */}
          {stats.topBatsmen && stats.topBatsmen.length > 0 && (
            <View style={styles.leaderboardCard}>
              <View style={styles.leaderboardHeaderRed}>
                <Icon name="trending-up" size={20} color="white" />
                <Text style={styles.leaderboardTitle}>Top Batsmen</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.table}>
                  <View style={styles.tableHeaderRow}>
                    <Text style={[styles.th, { width: 50 }]}>Rank</Text>
                    <Text style={[styles.th, { width: 120 }]}>Player</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>Runs</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>Balls</Text>
                    <Text style={[styles.th, { width: 50, textAlign: 'center' }]}>4s</Text>
                    <Text style={[styles.th, { width: 50, textAlign: 'center' }]}>6s</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>POM</Text>
                  </View>
                  {stats.topBatsmen.map((player, index) => (
                    <View key={player.playerId} style={styles.tableRow}>
                      <View style={[styles.td, { width: 50 }]}>
                        <RankBadge rank={index + 1} />
                      </View>
                      <Text style={[styles.td, styles.playerName, { width: 120 }]} numberOfLines={1}>
                        {player.playerName}
                      </Text>
                      <Text style={[styles.td, styles.highlightValue, { width: 60, textAlign: 'center' }]}>
                        {player.runs}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 60, textAlign: 'center' }]}>
                        {player.ballsFaced}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 50, textAlign: 'center' }]}>
                        {player.fours}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 50, textAlign: 'center' }]}>
                        {player.sixes}
                      </Text>
                      <View style={[styles.td, { width: 60, alignItems: 'center' }]}>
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

          {/* Top Bowlers Leaderboard */}
          {stats.topBowlers && stats.topBowlers.length > 0 && (
            <View style={styles.leaderboardCard}>
              <View style={styles.leaderboardHeaderRed}>
                <Icon name="target" size={20} color="white" />
                <Text style={styles.leaderboardTitle}>Top Bowlers</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.table}>
                  <View style={styles.tableHeaderRow}>
                    <Text style={[styles.th, { width: 50 }]}>Rank</Text>
                    <Text style={[styles.th, { width: 120 }]}>Player</Text>
                    <Text style={[styles.th, { width: 70, textAlign: 'center' }]}>Wickets</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>Runs</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>Balls</Text>
                    <Text style={[styles.th, { width: 80, textAlign: 'center' }]}>Economy</Text>
                    <Text style={[styles.th, { width: 60, textAlign: 'center' }]}>POM</Text>
                  </View>
                  {stats.topBowlers.map((player, index) => (
                    <View key={player.playerId} style={styles.tableRow}>
                      <View style={[styles.td, { width: 50 }]}>
                        <RankBadge rank={index + 1} />
                      </View>
                      <Text style={[styles.td, styles.playerName, { width: 120 }]} numberOfLines={1}>
                        {player.playerName}
                      </Text>
                      <Text style={[styles.td, styles.highlightValue, { width: 70, textAlign: 'center' }]}>
                        {player.wickets}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 60, textAlign: 'center' }]}>
                        {player.runsConceded}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 60, textAlign: 'center' }]}>
                        {player.ballsBowled}
                      </Text>
                      <Text style={[styles.td, styles.secondaryValue, { width: 80, textAlign: 'center' }]}>
                        {player.economy?.toFixed(2) || "0.00"}
                      </Text>
                      <View style={[styles.td, { width: 60, alignItems: 'center' }]}>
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
        </View>
      )}
    </ScrollView>
  );
}

function RankBadge({ rank }) {
  const getBadgeStyle = (rank) => {
    switch (rank) {
      case 1:
        return { backgroundColor: '#eab308' }; // yellow-500
      case 2:
        return { backgroundColor: '#9ca3af' }; // gray-400
      case 3:
        return { backgroundColor: '#f97316' }; // orange-500
      default:
        return { backgroundColor: '#e5e7eb' }; // gray-200
    }
  };

  const textColor = rank <= 3 ? 'white' : '#374151'; // gray-700

  return (
    <View style={[styles.rankBadge, getBadgeStyle(rank)]}>
      <Text style={[styles.rankBadgeText, { color: textColor }]}>{rank}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  contentContainer: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  centerContainerSmall: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    margin: 16,
  },
  errorText: {
    color: '#b91c1c',
  },
  selectorCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#6b7280',
    textAlign: 'center',
  },
  statsContainer: {
    gap: 16,
  },
  motmCard: {
    backgroundColor: '#eab308', // yellow-500
    borderRadius: 8,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    marginBottom: 8,
  },
  motmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  motmTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  motmName: {
    fontSize: 30,
    fontWeight: 'bold',
    color: 'white',
  },
  motmSubtitle: {
    color: '#fef08a', // yellow-100
    marginTop: 4,
  },
  performersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  performerCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  performerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  performerTitle: {
    fontWeight: '600',
    color: '#1f2937',
  },
  performerName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  performerDetail: {
    color: '#4b5563',
    marginTop: 4,
  },
  leaderboardCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 16,
  },
  leaderboardHeaderRed: {
    backgroundColor: '#ef4444', // red-500
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leaderboardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  table: {
    minWidth: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    alignItems: 'center',
  },
  th: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
    textTransform: 'uppercase',
  },
  td: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  playerName: {
    fontWeight: '600',
    color: '#1f2937',
  },
  highlightValue: {
    fontWeight: 'bold',
    color: '#ef4444',
  },
  secondaryValue: {
    color: '#4b5563',
  },
  pomBadge: {
    backgroundColor: '#fef3c7', // yellow-100
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pomText: {
    color: '#92400e', // yellow-800
    fontSize: 12,
    fontWeight: '600',
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  // Custom Picker Styles
  pickerButton: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: {
    color: '#1f2937',
    fontSize: 16,
    flex: 1,
  },
  pickerPlaceholder: {
    color: '#9ca3af',
    fontSize: 16,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  pickerModalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    maxHeight: '70%',
    width: '100%',
    alignSelf: 'center',
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingBottom: 12,
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#374151',
  },
  pickerOptionTextSelected: {
    color: '#dc2626',
    fontWeight: 'bold',
  },
});
