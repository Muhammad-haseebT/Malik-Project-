import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Modal, Image, ActivityIndicator, Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/Feather";
import { getPlayers } from "../api/playerApi";
import { getPlayerStatsByIdAndSport } from "../api/statsApi";

// ─── Constants ────────────────────────────────────────────────────────────────
const SPORTS = [
  { key: "cricket",      label: "Cricket",      emoji: "🏏" },
  { key: "futsal",       label: "Futsal",        emoji: "⚽" },
  { key: "volleyball",   label: "Volleyball",    emoji: "🏐" },
  { key: "badminton",    label: "Badminton",     emoji: "🏸" },
  { key: "table tennis", label: "Table Tennis",  emoji: "🏓" },
  { key: "ludo",         label: "Ludo",          emoji: "🎲" },
  { key: "chess",        label: "Chess",         emoji: "♟️" },
];

const SPORT_STATS = {
  cricket: [
    { key: "matchesPlayed",  label: "Matches" },
    { key: "runsScored",     label: "Runs" },
    { key: "average",        label: "Batting Avg", decimal: 2 },
    { key: "strikeRate",     label: "Strike Rate", decimal: 2 },
    { key: "highestScore",   label: "Highest Score" },
    { key: "fours",          label: "Fours (4s)" },
    { key: "sixes",          label: "Sixes (6s)" },
    { key: "wicketsTaken",   label: "Wickets" },
    { key: "economy",        label: "Economy",  decimal: 2, lowerIsBetter: true },
    { key: "bowlingAverage", label: "Bowling Avg", decimal: 2, lowerIsBetter: true },
    { key: "bestBowling",    label: "Best Bowling", isString: true },
    { key: "catches",        label: "Catches" },
  ],
  futsal: [
    { key: "matchesPlayed", label: "Matches" },
    { key: "goals",         label: "Goals" },
    { key: "assists",       label: "Assists" },
    { key: "futsalFouls",   label: "Fouls", lowerIsBetter: true },
    { key: "yellowCards",   label: "Yellow Cards", lowerIsBetter: true },
    { key: "redCards",      label: "Red Cards",    lowerIsBetter: true },
  ],
  volleyball: [
    { key: "matchesPlayed", label: "Matches" },
    { key: "goals",         label: "Points" },
    { key: "assists",       label: "Aces" },
    { key: "futsalFouls",   label: "Blocks" },
    { key: "yellowCards",   label: "Attack Errors", lowerIsBetter: true },
    { key: "redCards",      label: "Service Errors", lowerIsBetter: true },
  ],
  badminton: [
    { key: "matchesPlayed", label: "Matches" },
    { key: "goals",         label: "Points" },
    { key: "assists",       label: "Smashes" },
    { key: "futsalFouls",   label: "Faults", lowerIsBetter: true },
  ],
  "table tennis": [
    { key: "matchesPlayed", label: "Matches" },
    { key: "goals",         label: "Points" },
    { key: "assists",       label: "Games Won" },
    { key: "futsalFouls",   label: "Errors", lowerIsBetter: true },
  ],
  ludo:  [{ key: "matchesPlayed", label: "Matches" }, { key: "goals", label: "Games Won" }],
  chess: [{ key: "matchesPlayed", label: "Matches" }, { key: "goals", label: "Wins" }],
};

// ─── Player picker helper ─────────────────────────────────────────────────────
function PlayerPicker({ players, value, onChange, side }) {
  const [open, setOpen] = useState(false);
  const selected = players.find(p => String(p.id) === String(value));
  const name = selected ? (selected.name || selected.account?.name || `#${selected.id}`) : null;

  return (
    <>
      <TouchableOpacity
        style={[styles.playerPickerBtn, side === "left" ? styles.playerPickerLeft : styles.playerPickerRight]}
        onPress={() => setOpen(true)}
      >
        {selected ? (
          <View style={styles.playerPickerSelected}>
            <View style={styles.playerAvatar}>
              {selected.profilePhotoUrl
                ? <Image source={{ uri: selected.profilePhotoUrl }} style={styles.playerAvatarImg} />
                : <Text style={styles.playerAvatarText}>{name?.charAt(0)?.toUpperCase() || "P"}</Text>}
            </View>
            <Text style={styles.playerPickerName} numberOfLines={1}>{name}</Text>
          </View>
        ) : (
          <Text style={styles.playerPickerPlaceholder}>
            {side === "left" ? "Select Player 1" : "Select Player 2"}
          </Text>
        )}
      </TouchableOpacity>

      {/* Use Modal so FlatList/ScrollView is NOT nested inside outer ScrollView */}
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <TouchableOpacity
          style={styles.pickerModalBg}
          activeOpacity={1}
          onPress={() => setOpen(false)}
        >
          <View style={styles.pickerModalSheet}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>Select Player</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Icon name="x" size={20} color="#374151" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {players.map((item) => (
                <TouchableOpacity
                  key={String(item.id)}
                  style={styles.dropdownItem}
                  onPress={() => { onChange(item.id); setOpen(false); }}
                >
                  <Text style={[styles.dropdownItemText, String(value) === String(item.id) && styles.dropdownItemActive]}>
                    {item.name || item.account?.name || `Player ${item.id}`}
                  </Text>
                  {String(value) === String(item.id) && <Icon name="check" size={16} color="#dc2626" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function PlayerComparisonScreen() {
  const navigation = useNavigation();
  const [players, setPlayers] = useState([]);
  const [player1Id, setPlayer1Id] = useState(null);
  const [player2Id, setPlayer2Id] = useState(null);
  const [activeSport, setActiveSport] = useState("cricket");
  const [stats1, setStats1] = useState(null);
  const [stats2, setStats2] = useState(null);
  const [loading1, setLoading1] = useState(false);
  const [loading2, setLoading2] = useState(false);
  const cancel1 = useRef(false);
  const cancel2 = useRef(false);

  useEffect(() => {
    getPlayers()
      .then(res => setPlayers(res.data || []))
      .catch(e => console.error("Error fetching players:", e));
  }, []);

  useEffect(() => {
    if (!player1Id) { setStats1(null); return; }
    cancel1.current = false;
    setLoading1(true); setStats1(null);
    getPlayerStatsByIdAndSport(player1Id, activeSport)
      .then(res => { if (!cancel1.current) setStats1(res); })
      .catch(e => console.error("P1 stats:", e))
      .finally(() => { if (!cancel1.current) setLoading1(false); });
    return () => { cancel1.current = true; };
  }, [player1Id, activeSport]);

  useEffect(() => {
    if (!player2Id) { setStats2(null); return; }
    cancel2.current = false;
    setLoading2(true); setStats2(null);
    getPlayerStatsByIdAndSport(player2Id, activeSport)
      .then(res => { if (!cancel2.current) setStats2(res); })
      .catch(e => console.error("P2 stats:", e))
      .finally(() => { if (!cancel2.current) setLoading2(false); });
    return () => { cancel2.current = true; };
  }, [player2Id, activeSport]);

  const p1 = players.find(p => String(p.id) === String(player1Id));
  const p2 = players.find(p => String(p.id) === String(player2Id));
  const statConfig = SPORT_STATS[activeSport] || SPORT_STATS.cricket;

  const formatVal = (val, cfg) => {
    if (val === undefined || val === null) return "—";
    if (cfg.isString) return val || "—";
    if (cfg.decimal !== undefined && typeof val === "number") return val.toFixed(cfg.decimal);
    return String(val);
  };

  const getCellStyle = (v1, v2, cfg) => {
    if (cfg.isString) return {};
    const n1 = Number(v1) || 0;
    const n2 = Number(v2) || 0;
    if (n1 === 0 && n2 === 0) return {};
    if (n1 === n2) return styles.cellTie;
    const v1Better = cfg.lowerIsBetter ? n1 < n2 : n1 > n2;
    return v1Better ? styles.cellWin : styles.cellLoss;
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Player Comparison</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Sport selector pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sportScroll}>
          {SPORTS.map(({ key, label, emoji }) => (
            <TouchableOpacity
              key={key}
              style={[styles.sportPill, activeSport === key && styles.sportPillActive]}
              onPress={() => setActiveSport(key)}
            >
              <Text style={[styles.sportPillText, activeSport === key && styles.sportPillTextActive]}>
                {emoji} {label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Player selectors */}
        <View style={styles.selectorsRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.selectorLabel}>PLAYER 1</Text>
            <PlayerPicker players={players} value={player1Id} onChange={setPlayer1Id} side="left" />
          </View>
          <View style={styles.vsBadge}><Text style={styles.vsText}>VS</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.selectorLabel, { textAlign: "right" }]}>PLAYER 2</Text>
            <PlayerPicker players={players} value={player2Id} onChange={setPlayer2Id} side="right" />
          </View>
        </View>

        {/* Empty prompt */}
        {(!player1Id || !player2Id) && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>⚔️</Text>
            <Text style={styles.emptyTitle}>Select Two Players</Text>
            <Text style={styles.emptySub}>Choose two athletes and a sport to compare stats side-by-side.</Text>
          </View>
        )}

        {/* Comparison table */}
        {player1Id && player2Id && (
          <View style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableHeaderStat}>Statistic</Text>
              <Text style={styles.tableHeaderPlayer}>{p1?.name?.split(" ")[0] || "P1"}</Text>
              <Text style={styles.tableHeaderPlayer}>{p2?.name?.split(" ")[0] || "P2"}</Text>
            </View>
            {statConfig.map(cfg => {
              const v1 = stats1?.[cfg.key];
              const v2 = stats2?.[cfg.key];
              return (
                <View key={cfg.key} style={styles.tableRow}>
                  <Text style={styles.tableStatLabel}>{cfg.label}</Text>
                  <View style={[styles.tableCell, !loading1 && !loading2 && getCellStyle(v1, v2, cfg)]}>
                    {loading1
                      ? <View style={styles.skeleton} />
                      : <Text style={styles.tableCellText}>{formatVal(v1, cfg)}</Text>}
                  </View>
                  <View style={[styles.tableCell, !loading1 && !loading2 && getCellStyle(v2, v1, cfg)]}>
                    {loading2
                      ? <View style={styles.skeleton} />
                      : <Text style={styles.tableCellText}>{formatVal(v2, cfg)}</Text>}
                  </View>
                </View>
              );
            })}
            {!loading1 && !loading2 && !stats1 && !stats2 && (
              <Text style={styles.noDataText}>No statistical data for this sport.</Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f3f4f6" },
  header: { backgroundColor: "#dc2626", padding: 16, flexDirection: "row", alignItems: "center", elevation: 4 },
  backBtn: { padding: 4, marginRight: 10 },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "700" },
  scroll: { padding: 14, paddingBottom: 40 },
  sportScroll: { marginBottom: 14 },
  sportPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: "white", borderWidth: 1.5, borderColor: "#e5e7eb", marginRight: 8 },
  sportPillActive: { backgroundColor: "#dc2626", borderColor: "#dc2626" },
  sportPillText: { color: "#374151", fontWeight: "700", fontSize: 12 },
  sportPillTextActive: { color: "white" },
  // Player selectors
  selectorsRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  selectorLabel: { fontSize: 10, fontWeight: "800", color: "#9ca3af", marginBottom: 4, letterSpacing: 0.5 },
  vsBadge: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#e5e7eb", alignItems: "center", justifyContent: "center", marginTop: 16 },
  vsText: { fontWeight: "900", color: "#6b7280", fontSize: 13 },
  playerPickerBtn: { backgroundColor: "white", borderRadius: 10, padding: 10, borderWidth: 2, minHeight: 60, justifyContent: "center" },
  playerPickerLeft: { borderColor: "#ef4444" },
  playerPickerRight: { borderColor: "#3b82f6" },
  playerPickerSelected: { flexDirection: "row", alignItems: "center", gap: 8 },
  playerAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#f3f4f6", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  playerAvatarImg: { width: 36, height: 36 },
  playerAvatarText: { fontSize: 16, fontWeight: "700", color: "#6b7280" },
  playerPickerName: { fontSize: 13, fontWeight: "700", color: "#1f2937", flex: 1 },
  playerPickerPlaceholder: { fontSize: 13, color: "#9ca3af", textAlign: "center" },
  // Dropdown
  dropdownOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 },
  dropdown: { backgroundColor: "white", borderRadius: 12, elevation: 10, padding: 12, marginTop: 4, borderWidth: 1, borderColor: "#e5e7eb" },
  dropdownHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  dropdownTitle: { fontSize: 15, fontWeight: "700", color: "#1f2937" },
  dropdownItem: { paddingVertical: 12, borderBottomWidth: 1, borderColor: "#f3f4f6", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dropdownItemText: { fontSize: 14, color: "#374151" },
  dropdownItemActive: { color: "#dc2626", fontWeight: "700" },
  // Modal picker styles
  pickerModalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerModalSheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '70%',
  },
  // Empty state
  emptyBox: { backgroundColor: "white", borderRadius: 16, padding: 40, alignItems: "center", marginTop: 16 },
  emptyIcon: { fontSize: 48, marginBottom: 10 },
  emptyTitle: { fontSize: 20, fontWeight: "800", color: "#1f2937", marginBottom: 6 },
  emptySub: { color: "#6b7280", textAlign: "center", fontSize: 14 },
  // Table
  tableCard: { backgroundColor: "white", borderRadius: 14, overflow: "hidden", elevation: 2, shadowColor: "#000", shadowOpacity: 0.07, shadowRadius: 4 },
  tableHeader: { backgroundColor: "#1f2937", flexDirection: "row", paddingVertical: 10, paddingHorizontal: 12 },
  tableHeaderStat: { flex: 2, color: "#9ca3af", fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  tableHeaderPlayer: { flex: 1, color: "#d1d5db", fontSize: 10, fontWeight: "800", textAlign: "center", textTransform: "uppercase" },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#f3f4f6" },
  tableStatLabel: { flex: 2, paddingVertical: 12, paddingHorizontal: 12, fontSize: 13, fontWeight: "600", color: "#374151" },
  tableCell: { flex: 1, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  tableCellText: { fontSize: 13, fontWeight: "700", color: "#1f2937" },
  cellWin: { backgroundColor: "#f0fdf4" },
  cellLoss: { backgroundColor: "#fef2f2" },
  cellTie: { backgroundColor: "#f9fafb" },
  skeleton: { width: 40, height: 14, backgroundColor: "#e5e7eb", borderRadius: 4 },
  noDataText: { textAlign: "center", color: "#9ca3af", fontSize: 13, fontStyle: "italic", padding: 16 },
});
