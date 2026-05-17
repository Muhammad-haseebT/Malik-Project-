import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import { getData } from "../../../utils/storage";
import LoadingSpinner from "../../common/LoadingSpinner";

import CricketPlayerStats from "./CricketPlayerStats";
import FutsalPlayerStats from "./FutsalPlayerStats";
import VolleyballPlayerStats from "./VolleyballPlayerStats";
import BadmintonPlayerStats from "./BadmintonPlayerStats";
import TableTennisPlayerStats from "./TableTennisPlayerStats";
import LudoPlayerStats from "./LudoPlayerStats";
import ChessPlayerStats from "./ChessPlayerStats";

import {
  getPlayerStats,
  getPlayerTournamentStats,
  getTournamentNamesandIds,
} from "../../../api/statsApi";

const SPORTS = [
  { key: "cricket", label: "Cricket", emoji: "🏏" },
  { key: "futsal", label: "Futsal", emoji: "⚽" },
  { key: "volleyball", label: "Volleyball", emoji: "🏐" },
  { key: "badminton", label: "Badminton", emoji: "🏸" },
  { key: "table tennis", label: "Table Tennis", emoji: "🏓" },
  { key: "ludo", label: "Ludo", emoji: "🎲" },
  { key: "chess", label: "Chess", emoji: "♟️" },
];

function StatsComponent({ activeSport, stats }) {
  const s = activeSport?.toLowerCase();
  if (s === "futsal") return <FutsalPlayerStats stats={stats} />;
  if (s === "volleyball") return <VolleyballPlayerStats stats={stats} />;
  if (s === "badminton") return <BadmintonPlayerStats stats={stats} />;
  if (s === "table tennis" || s === "tabletennis")
    return <TableTennisPlayerStats stats={stats} />;
  if (s === "ludo") return <LudoPlayerStats stats={stats} />;
  if (s === "chess") return <ChessPlayerStats stats={stats} />;
  return <CricketPlayerStats stats={stats} />;
}

export default function PlayerStats() {
  const [overallStats, setOverallStats] = useState(null);
  const [tournamentStats, setTournamentStats] = useState(null);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState("");
  const [loading, setLoading] = useState(true);
  const [tournamentLoading, setTournamentLoading] = useState(false);
  const [sportLoading, setSportLoading] = useState(false);
  const [error, setError] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [activeView, setActiveView] = useState("overall");
  const [manualSport, setManualSport] = useState(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const account = await getData("account");
        if (!account) throw new Error("No account found");
        
        const pid = account.playerId;
        setPlayerId(pid);
        
        const [statsRes, toursRes] = await Promise.all([
          getPlayerStats(pid),
          getTournamentNamesandIds(),
        ]);
        setOverallStats(statsRes);
        setTournaments(
          toursRes.map((item) => {
            const id = Object.keys(item)[0];
            return { id, name: item[id] };
          })
        );
      } catch (err) {
        setError("Failed to load player statistics");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleTournamentChange = async (tournamentId) => {
    setPickerVisible(false);
    if (!tournamentId) {
      setTournamentStats(null);
      setSelectedTournament("");
      return;
    }
    try {
      setTournamentLoading(true);
      setSelectedTournament(tournamentId);
      setTournamentStats(
        await getPlayerTournamentStats(playerId, tournamentId)
      );
    } catch {
      setError("Failed to load tournament statistics");
    } finally {
      setTournamentLoading(false);
    }
  };

  const handleSportChange = async (sport) => {
    setManualSport(sport);
    if (activeView === "overall" && playerId) {
      try {
        setSportLoading(true);
        setOverallStats(await getPlayerStats(playerId, sport));
      } catch (err) {
        console.error(err);
      } finally {
        setSportLoading(false);
      }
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
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const stats = activeView === "overall" ? overallStats : tournamentStats;
  const detected = stats?.sport?.toLowerCase() || "cricket";
  const activeSport = activeView === "overall" && manualSport ? manualSport : detected;

  const selectedTournamentName = tournaments.find(t => t.id === selectedTournament)?.name || "Choose a tournament...";

  return (
    <ScrollView style={styles.container}>
      {/* View Toggle */}
      <View style={styles.card}>
        <View style={styles.toggleRow}>
          {[
            { key: "overall", label: "Overall Stats" },
            { key: "tournament", label: "By Tournament" },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              onPress={() => setActiveView(item.key)}
              style={[
                styles.toggleButton,
                activeView === item.key && styles.toggleButtonActive
              ]}
            >
              <Text
                style={[
                  styles.toggleButtonText,
                  activeView === item.key && styles.toggleButtonTextActive
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Sport Selector */}
      {activeView === "overall" && overallStats && (
        <View style={styles.card}>
          <Text style={styles.label}>SPORT</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sportList}>
            {SPORTS.map(({ key, label, emoji }) => {
              const isActive = activeSport === key;
              return (
                <TouchableOpacity
                  key={key}
                  disabled={sportLoading}
                  onPress={() => handleSportChange(key)}
                  style={[
                    styles.sportBadge,
                    isActive ? styles.sportBadgeActive : styles.sportBadgeInactive,
                    sportLoading && styles.sportBadgeDisabled,
                  ]}
                >
                  <Text style={[styles.sportEmoji, isActive && styles.textWhite]}>{emoji}</Text>
                  <Text style={[styles.sportText, isActive && styles.textWhite]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Tournament Selector */}
      {activeView === "tournament" && (
        <View style={styles.card}>
          <Text style={styles.label}>Select Tournament</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setPickerVisible(true)}
          >
            <Text style={styles.pickerButtonText}>{selectedTournamentName}</Text>
            <Icon name="chevron-down" size={20} color="#6b7280" />
          </TouchableOpacity>
          
          {tournamentStats?.sport && (
            <Text style={styles.sportHintText}>
              Sport: <Text style={styles.sportHintBold}>{tournamentStats.sport}</Text>
            </Text>
          )}

          {/* Tournament Picker Modal */}
          <Modal visible={pickerVisible} transparent animationType="fade" onRequestClose={() => setPickerVisible(false)}>
            <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setPickerVisible(false)}>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeader}>Select Tournament</Text>
                <FlatList
                  data={[{id: "", name: "Choose a tournament..."}, ...tournaments]}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.modalItem}
                      onPress={() => handleTournamentChange(item.id)}
                    >
                      <Text style={[styles.modalItemText, selectedTournament === item.id && styles.modalItemTextActive]}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            </TouchableOpacity>
          </Modal>
        </View>
      )}

      {/* Loaders */}
      {sportLoading || tournamentLoading ? (
        <View style={styles.centerContainerSmall}>
          <LoadingSpinner size="medium" />
        </View>
      ) : null}

      {/* Empty State */}
      {activeView === "tournament" && !selectedTournament && !tournamentLoading && (
        <View style={styles.emptyCard}>
          <Icon name="award" size={64} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Select a Tournament</Text>
          <Text style={styles.emptySubtitle}>Choose a tournament to view your stats</Text>
        </View>
      )}

      {/* Stats Content */}
      {stats && !tournamentLoading && !sportLoading && (
        <View style={{ marginBottom: 40 }}>
          <StatsComponent activeSport={activeSport} stats={stats} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f9fafb',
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
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    margin: 16,
  },
  errorText: {
    color: '#b91c1c',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleRow: {
    flexDirection: 'row',
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  toggleButtonActive: {
    backgroundColor: '#ef4444',
  },
  toggleButtonText: {
    color: '#374151',
    fontWeight: '500',
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  sportList: {
    paddingBottom: 4,
  },
  sportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 8,
  },
  sportBadgeInactive: {
    backgroundColor: '#fff',
    borderColor: '#e5e7eb',
  },
  sportBadgeActive: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  sportBadgeDisabled: {
    opacity: 0.6,
  },
  sportEmoji: {
    marginRight: 4,
  },
  sportText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  textWhite: {
    color: '#fff',
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  pickerButtonText: {
    color: '#111827',
    fontSize: 16,
  },
  sportHintText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
  },
  sportHintBold: {
    fontWeight: '600',
    textTransform: 'capitalize',
    color: '#374151',
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#6b7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1f2937',
  },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalItemText: {
    fontSize: 16,
    color: '#4b5563',
  },
  modalItemTextActive: {
    color: '#ef4444',
    fontWeight: 'bold',
  },
});
