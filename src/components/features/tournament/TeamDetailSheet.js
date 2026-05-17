import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, Modal, StyleSheet, ActivityIndicator } from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import axios from "axios";
import { ip as url } from "../../../../config";

export default function TeamDetailSheet({ team, tournamentId, sportId, onClose }) {
  const [activeTab, setActiveTab] = useState("players");
  const [players, setPlayers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [playersRes, statsRes] = await Promise.all([
          axios.get(`${url}team/${team.id}/players`),
          axios.get(`${url}team/${team.id}/stats`)
        ]);
        setPlayers(playersRes.data || []);
        setStats(statsRes.data || null);
      } catch (err) {
        console.error("Error fetching team details:", err);
      } finally {
        setLoading(false);
      }
    };
    if (team?.id) {
      fetchData();
    }
  }, [team?.id]);

  const getStatusColor = (status) => {
    if (status === "APPROVED") return { bg: "#dcfce7", text: "#15803d" };
    if (status === "REJECTED") return { bg: "#fee2e2", text: "#b91c1c" };
    return { bg: "#fef3c7", text: "#b45309" };
  };

  const statusColor = getStatusColor(team.status);

  return (
    <Modal visible={!!team} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
        
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{team.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
                <Text style={[styles.statusText, { color: statusColor.text }]}>{team.status}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Icon name="x" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Sub-tabs */}
          <View style={styles.tabs}>
            <TouchableOpacity 
              style={[styles.tab, activeTab === "players" ? styles.activeTab : styles.inactiveTab]} 
              onPress={() => setActiveTab("players")}
            >
              <Text style={[styles.tabText, activeTab === "players" ? styles.activeTabText : styles.inactiveTabText]}>
                👥 Players
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, activeTab === "stats" ? styles.activeTab : styles.inactiveTab]} 
              onPress={() => setActiveTab("stats")}
            >
              <Text style={[styles.tabText, activeTab === "stats" ? styles.activeTabText : styles.inactiveTabText]}>
                📊 Stats
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {loading ? (
              <ActivityIndicator size="large" color="#dc2626" style={{ marginTop: 40 }} />
            ) : activeTab === "players" ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                {players.length === 0 ? (
                  <Text style={styles.emptyText}>No approved players yet</Text>
                ) : (
                  players.map(p => (
                    <View key={p.id} style={styles.playerRow}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{p.name?.[0]?.toUpperCase()}</Text>
                      </View>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerName}>{p.name}</Text>
                        <Text style={styles.playerRole}>{p.isCreator ? "Captain" : "Player"}</Text>
                      </View>
                      {p.isCreator && (
                        <View style={styles.captainBadge}>
                          <Text style={styles.captainBadgeText}>C</Text>
                        </View>
                      )}
                    </View>
                  ))
                )}
              </ScrollView>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Match record */}
                <View style={styles.statsGrid}>
                  <View style={[styles.statBox, { backgroundColor: "#eff6ff" }]}>
                    <Text style={[styles.statValue, { color: "#1d4ed8" }]}>{stats?.matchesPlayed ?? 0}</Text>
                    <Text style={[styles.statLabel, { color: "#1d4ed8" }]}>Played</Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: "#f0fdf4" }]}>
                    <Text style={[styles.statValue, { color: "#15803d" }]}>{stats?.wins ?? 0}</Text>
                    <Text style={[styles.statLabel, { color: "#15803d" }]}>Won</Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: "#fef2f2" }]}>
                    <Text style={[styles.statValue, { color: "#b91c1c" }]}>{stats?.losses ?? 0}</Text>
                    <Text style={[styles.statLabel, { color: "#b91c1c" }]}>Lost</Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: "#fefce8" }]}>
                    <Text style={[styles.statValue, { color: "#a16207" }]}>{stats?.draws ?? 0}</Text>
                    <Text style={[styles.statLabel, { color: "#a16207" }]}>Draw</Text>
                  </View>
                </View>

                {/* Sport-specific stats */}
                {(sportId == 1 || stats?.sport === "cricket") && (
                  <View style={styles.sportStatsBox}>
                    <Text style={styles.sportStatsTitle}>CRICKET STATS</Text>
                    {[
                      ["Total Runs", stats?.totalRunsScored],
                      ["Total Wickets", stats?.totalWicketsTaken],
                      ["Fours", stats?.totalFours],
                      ["Sixes", stats?.totalSixes],
                      ["Catches", stats?.totalCatches],
                      ["NRR", stats?.nrr?.toFixed(2)],
                    ].map(([label, val], idx) => (
                      <View key={label} style={[styles.sportStatRow, idx > 0 && styles.sportStatBorder]}>
                        <Text style={styles.sportStatLabel}>{label}</Text>
                        <Text style={styles.sportStatVal}>{val ?? 0}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {(sportId == 2 || stats?.sport === "futsal") && (
                  <View style={styles.sportStatsBox}>
                    <Text style={styles.sportStatsTitle}>FUTSAL STATS</Text>
                    {[
                      ["Goals", stats?.totalGoals],
                      ["Assists", stats?.totalAssists],
                      ["Goals For", stats?.goalsFor],
                      ["Goals Against", stats?.goalsAgainst],
                      ["Yellow Cards", stats?.totalYellowCards],
                      ["Red Cards", stats?.totalRedCards],
                    ].map(([label, val], idx) => (
                      <View key={label} style={[styles.sportStatRow, idx > 0 && styles.sportStatBorder]}>
                        <Text style={styles.sportStatLabel}>{label}</Text>
                        <Text style={styles.sportStatVal}>{val ?? 0}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Top performer */}
                {stats?.topScorerName && (
                  <View style={styles.topPerformerBox}>
                    <Text style={styles.topPerformerTitle}>⭐ TOP PERFORMER</Text>
                    <Text style={styles.topPerformerName}>{stats.topScorerName}</Text>
                    <Text style={styles.topPerformerStat}>{stats.topScorerStat}</Text>
                  </View>
                )}
                <View style={{ height: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  closeBtn: {
    padding: 8,
    backgroundColor: "#f3f4f6",
    borderRadius: 20,
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: "#dc2626",
  },
  inactiveTab: {
    backgroundColor: "#f3f4f6",
  },
  tabText: {
    fontWeight: "bold",
    fontSize: 14,
  },
  activeTabText: {
    color: "white",
  },
  inactiveTabText: {
    color: "#4b5563",
  },
  content: {
    padding: 20,
    maxHeight: 400,
  },
  emptyText: {
    textAlign: "center",
    color: "#9ca3af",
    marginTop: 40,
    fontSize: 15,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#f3f4f6",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#dc2626",
    fontWeight: "bold",
    fontSize: 16,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1f2937",
  },
  playerRole: {
    fontSize: 13,
    color: "#9ca3af",
    marginTop: 2,
  },
  captainBadge: {
    backgroundColor: "#dc2626",
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  captainBadgeText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statBox: {
    width: "23%",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "900",
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 4,
  },
  sportStatsBox: {
    backgroundColor: "#f9fafb",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  sportStatsTitle: {
    fontWeight: "bold",
    color: "#374151",
    fontSize: 12,
    marginBottom: 12,
  },
  sportStatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  sportStatBorder: {
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  sportStatLabel: {
    color: "#4b5563",
    fontSize: 14,
  },
  sportStatVal: {
    fontWeight: "bold",
    fontSize: 14,
    color: "#1f2937",
  },
  topPerformerBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fee2e2",
    borderRadius: 16,
    padding: 16,
  },
  topPerformerTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#dc2626",
    marginBottom: 6,
  },
  topPerformerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 2,
  },
  topPerformerStat: {
    fontSize: 13,
    color: "#4b5563",
  },
});
