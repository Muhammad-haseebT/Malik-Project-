import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  TextInput, ScrollView, Alert, ActivityIndicator
} from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import {
  getMatchesByTournamentId, createMatch, updateMatch, generateFixturesApi
} from "../../../api/matchApi";
import { getTeamsByTournamentId } from "../../../api/teamApi";
import Loading from "../../common/LoadingSpinner";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Custom Picker ────────────────────────────────────────────────────────────
function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [visible, setVisible] = useState(false);
  const selected = items.find(i => i.value === value);
  return (
    <>
      <TouchableOpacity style={styles.pickerButton} onPress={() => setVisible(true)}>
        <Text style={selected ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Icon name="chevron-down" size={18} color="#6b7280" />
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Icon name="x" size={22} color="#1f2937" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {items.map(item => (
                <TouchableOpacity
                  key={String(item.value)}
                  style={styles.pickerOption}
                  onPress={() => { onValueChange(item.value); setVisible(false); }}
                >
                  <Text style={[styles.pickerOptionText, value === item.value && styles.pickerOptionSelected]}>
                    {item.label}
                  </Text>
                  {value === item.value && <Icon name="check" size={18} color="#dc2626" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

// ─── FixtureCard ──────────────────────────────────────────────────────────────
function FixtureCard({ fixture, onEdit, sportId, isAdmin }) {
  const t1Winner = fixture.winnerTeam?.id === (fixture.team1?.id || fixture.team1Id);
  const t2Winner = fixture.winnerTeam?.id === (fixture.team2?.id || fixture.team2Id);
  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <View style={styles.cardTextWrap}>
          <Text style={[styles.teamName, t1Winner && styles.winnerText]}>
            {fixture.team1Name || fixture.team1?.name || "TBD"}
          </Text>
          <Text style={styles.vsLabel}>vs</Text>
          <Text style={[styles.teamName, t2Winner && styles.winnerText]}>
            {fixture.team2Name || fixture.team2?.name || "TBD"}
          </Text>
          <Text style={styles.fixtureSubtitle}>
            📅 {fixture.date} · ⏰ {fixture.time}
          </Text>
          <Text style={styles.fixtureDetail}>
            📍 {fixture.venue}{sportId == 1 ? ` · ${fixture.overs} Overs` : ""}
          </Text>
          {fixture.groupName ? (
            <View style={styles.groupBadge}>
              <Text style={styles.groupBadgeText}>{fixture.groupName}</Text>
            </View>
          ) : null}
        </View>
        {isAdmin && (
          <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(fixture)}>
            <Icon name="edit-2" size={14} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TournamentFixtures({ tournamentId, sportId, doubleWicket }) {
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [teams, setTeams] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'bracket'

  // Manual create/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [matchId, setMatchId] = useState("");
  const [check, setCheck] = useState(true);
  const [form, setForm] = useState({
    team1Id: "", team2Id: "", scorerId: "", mediaScorerUsername: "",
    commentatorUsername: "",
    venue: "", date: new Date().toISOString().split("T")[0],
    time: "14:00", overs: doubleWicket ? "2" : "20", tournamentId,
  });

  // Auto-generate modal
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [autoConfig, setAutoConfig] = useState({
    tournamentType: "ROUND_ROBIN",
    startDate: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    gapMinutes: "120",
    venue: "",
    overs: "20",
    scorerId: "",
    mediaScorerUsername: "",
    commentatorUsername: "",
  });

  const venues = [
    { label: "DPS Rawalpindi", value: "DPS Rawalpindi" },
    { label: "BIIT Ground", value: "BIIT Ground" },
    { label: "Shahbaz Sharif Complex", value: "Shahbaz Sharif Complex" },
    { label: "Post Graduate College Ground", value: "Post Graduate College Ground" },
  ];
  const tournamentTypes = [
    { label: "Round Robin", value: "ROUND_ROBIN" },
    { label: "League (Double Round Robin)", value: "LEAGUE" },
    { label: "Knockout", value: "KNOCK_OUT" },
    { label: "Mixed (Group + Knockout)", value: "MIXED" },
  ];

  useEffect(() => {
    AsyncStorage.getItem("account").then(res => {
      if (res) setIsAdmin(JSON.parse(res)?.role?.toUpperCase() === "ADMIN");
    });
  }, []);

  useEffect(() => { fetchData(); }, [tournamentId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fx, tm] = await Promise.all([
        getMatchesByTournamentId(tournamentId),
        getTeamsByTournamentId(tournamentId),
      ]);
      setFixtures(fx ?? []);
      setTeams(tm ?? []);
    } catch (e) {
      console.error("Error fetching fixtures:", e);
    } finally {
      setLoading(false);
    }
  };

  const teamOpts = teams.map(t => ({ label: t.name, value: t.id }));

  const handleChange = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleAutoChange = (k, v) => setAutoConfig(p => ({ ...p, [k]: v }));

  const handleEdit = (f) => {
    setMatchId(f.id);
    setCheck(false);
    setForm({
      team1Id: f.team1?.id || f.team1Id,
      team2Id: f.team2?.id || f.team2Id,
      scorerId: f.scorerId || "",
      mediaScorerUsername: f.mediaScorerUsername || "",
      commentatorUsername: f.commentatorUsername || "",
      venue: f.venue || "",
      date: f.date || "",
      time: f.time || "",
      overs: f.overs?.toString() || (doubleWicket ? "2" : "20"),
      tournamentId,
    });
    setModalOpen(true);
  };

  const handleCreate = () => {
    setCheck(true);
    setForm({
      team1Id: teams[0]?.id || "", team2Id: teams[1]?.id || "",
      scorerId: "", mediaScorerUsername: "", commentatorUsername: "", venue: "",
      date: new Date().toISOString().split("T")[0],
      time: "14:00", overs: doubleWicket ? "2" : "20", tournamentId,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.team1Id || !form.team2Id || !form.venue || !form.date || !form.time) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }
    try {
      check ? await createMatch(form) : await updateMatch(form, matchId);
      setModalOpen(false);
      fetchData();
    } catch (e) {
      Alert.alert("Error", e.response?.data || "Failed to save match.");
    }
  };

  const handleAutoSubmit = async () => {
    if (!autoConfig.venue) { Alert.alert("Error", "Please select a venue"); return; }
    if (teams.length < 2) { Alert.alert("Error", "At least 2 teams required"); return; }
    setGenerating(true);
    try {
      await generateFixturesApi(tournamentId, {
        ...autoConfig,
        gapMinutes: parseInt(autoConfig.gapMinutes),
      });
      setAutoModalOpen(false);
      await fetchData();
      setViewMode("bracket");
    } catch (e) {
      Alert.alert("Error", e.response?.data || "Failed to generate fixtures.");
    } finally {
      setGenerating(false);
    }
  };

  // ─── Bracket rendering ────────────────────────────────────────────────────
  const renderBracket = () => {
    if (!fixtures || fixtures.length === 0) {
      return <Text style={styles.emptyText}>No fixtures to display in bracket view.</Text>;
    }
    const hasGroups = fixtures.some(f => f.groupName);
    const rounds = {};
    fixtures.forEach(f => {
      const key = hasGroups ? (f.groupName || "Knockout") : (`Round ${f.roundNumber || 1}`);
      if (!rounds[key]) rounds[key] = [];
      rounds[key].push(f);
    });

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.bracketRow}>
          {Object.keys(rounds).sort().map(key => (
            <View key={key} style={styles.bracketColumn}>
              <Text style={styles.bracketColumnTitle}>{key}</Text>
              {rounds[key].map(f => (
                <FixtureCard key={f.id} fixture={f} onEdit={handleEdit} sportId={sportId} isAdmin={isAdmin} />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Fixtures</Text>
        {/* List / Bracket toggle */}
        <View style={styles.toggleWrap}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "list" && styles.toggleBtnActive]}
            onPress={() => setViewMode("list")}
          >
            <Icon name="list" size={14} color={viewMode === "list" ? "white" : "#6b7280"} />
            <Text style={[styles.toggleBtnText, viewMode === "list" && styles.toggleBtnTextActive]}>List</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "bracket" && styles.toggleBtnActive]}
            onPress={() => setViewMode("bracket")}
          >
            <Icon name="share-2" size={14} color={viewMode === "bracket" ? "white" : "#6b7280"} />
            <Text style={[styles.toggleBtnText, viewMode === "bracket" && styles.toggleBtnTextActive]}>Bracket</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? <Loading /> : (
        <ScrollView style={styles.listContainer}>
          {viewMode === "list" ? (
            fixtures.length > 0
              ? fixtures.map(f => (
                  <FixtureCard key={f.id} fixture={f} onEdit={handleEdit} sportId={sportId} isAdmin={isAdmin} />
                ))
              : <Text style={styles.emptyText}>No fixtures found</Text>
          ) : renderBracket()}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* FABs */}
      {isAdmin && (
        <View style={styles.fabContainer}>
          <TouchableOpacity style={styles.fabSecondary} onPress={() => setAutoModalOpen(true)}>
            <Icon name="zap" size={18} color="#dc2626" />
            <Text style={styles.fabSecondaryText}>Generate</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.fab} onPress={handleCreate}>
            <Icon name="plus" size={28} color="white" />
          </TouchableOpacity>
        </View>
      )}

      {/* ── Manual Create/Edit Modal ── */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{check ? "Create Fixture" : "Update Fixture"}</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Icon name="x" size={22} color="#1f2937" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.formScroll}>
              <View style={styles.vsRow}>
                <View style={{ flex: 1 }}>
                  <CustomPicker
                    value={form.team1Id}
                    onValueChange={v => handleChange("team1Id", v)}
                    items={teamOpts.filter(t => t.value !== form.team2Id)}
                    placeholder="Team 1"
                  />
                </View>
                <Text style={styles.vsText}>VS</Text>
                <View style={{ flex: 1 }}>
                  <CustomPicker
                    value={form.team2Id}
                    onValueChange={v => handleChange("team2Id", v)}
                    items={teamOpts.filter(t => t.value !== form.team1Id)}
                    placeholder="Team 2"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <CustomPicker
                  value={form.venue}
                  onValueChange={v => handleChange("venue", v)}
                  items={venues}
                  placeholder="Select Venue"
                />
              </View>

              <View style={styles.inputGroup}>
                <TextInput style={styles.input} placeholder="Scorer ID (Optional)"
                  value={form.scorerId} onChangeText={v => handleChange("scorerId", v)} />
              </View>
              <View style={styles.inputGroup}>
                <TextInput style={styles.input} placeholder="Media Person Username (Optional)"
                  value={form.mediaScorerUsername} onChangeText={v => handleChange("mediaScorerUsername", v)}
                  autoCapitalize="none" />
              </View>
              <View style={styles.inputGroup}>
                <TextInput style={styles.input} placeholder="Commentator Username (Optional)"
                  value={form.commentatorUsername} onChangeText={v => handleChange("commentatorUsername", v)}
                  autoCapitalize="none" />
              </View>

              <View style={styles.rowHalf}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                  <TextInput style={styles.input} value={form.date}
                    onChangeText={v => handleChange("date", v)} placeholder="YYYY-MM-DD" />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.label}>Time (HH:MM)</Text>
                  <TextInput style={styles.input} value={form.time}
                    onChangeText={v => handleChange("time", v)} placeholder="14:00" />
                </View>
              </View>

              {sportId == 1 && (
                <View style={styles.inputGroup}>
                  <TextInput
                    style={[styles.input, doubleWicket && { backgroundColor: "#e5e7eb", color: "#6b7280" }]}
                    placeholder="Total Overs"
                    value={form.overs}
                    keyboardType="numeric"
                    editable={!doubleWicket}
                    onChangeText={v => handleChange("overs", v)}
                  />
                </View>
              )}

              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
                <Text style={styles.submitBtnText}>{check ? "Create Fixture" : "Update Fixture"}</Text>
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Auto Generate Modal ── */}
      <Modal visible={autoModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Icon name="zap" size={20} color="#dc2626" />
                <Text style={styles.modalTitle}>Auto Generate Fixtures</Text>
              </View>
              <TouchableOpacity onPress={() => !generating && setAutoModalOpen(false)}>
                <Icon name="x" size={22} color="#1f2937" />
              </TouchableOpacity>
            </View>

            {/* Team count info */}
            <View style={styles.teamInfoBanner}>
              <Text style={styles.teamInfoText}>
                <Text style={{ fontWeight: "700" }}>{teams.length} teams</Text> registered
              </Text>
            </View>

            {teams.length < 2 ? (
              <Text style={styles.emptyText}>At least 2 teams are required.</Text>
            ) : (
              <ScrollView style={styles.formScroll}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Tournament Type</Text>
                  <CustomPicker
                    value={autoConfig.tournamentType}
                    onValueChange={v => handleAutoChange("tournamentType", v)}
                    items={tournamentTypes}
                    placeholder="Select Type"
                  />
                </View>

                <View style={styles.rowHalf}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Start Date</Text>
                    <TextInput style={styles.input} value={autoConfig.startDate}
                      onChangeText={v => handleAutoChange("startDate", v)} placeholder="YYYY-MM-DD" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.label}>Start Time</Text>
                    <TextInput style={styles.input} value={autoConfig.startTime}
                      onChangeText={v => handleAutoChange("startTime", v)} placeholder="09:00" />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Gap Between Matches (Minutes)</Text>
                  <TextInput style={styles.input} value={autoConfig.gapMinutes}
                    onChangeText={v => handleAutoChange("gapMinutes", v)}
                    keyboardType="numeric" placeholder="e.g. 120" />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Venue (all matches)</Text>
                  <CustomPicker
                    value={autoConfig.venue}
                    onValueChange={v => handleAutoChange("venue", v)}
                    items={venues}
                    placeholder="Select Venue"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Optional Details</Text>
                  <TextInput style={[styles.input, { marginBottom: 8 }]}
                    placeholder="Scorer ID" value={autoConfig.scorerId}
                    onChangeText={v => handleAutoChange("scorerId", v)} />
                  <TextInput style={[styles.input, { marginBottom: 8 }]}
                    placeholder="Media Scorer Username" value={autoConfig.mediaScorerUsername}
                    onChangeText={v => handleAutoChange("mediaScorerUsername", v)}
                    autoCapitalize="none" />
                  <TextInput style={styles.input}
                    placeholder="Commentator Username" value={autoConfig.commentatorUsername}
                    onChangeText={v => handleAutoChange("commentatorUsername", v)}
                    autoCapitalize="none" />
                </View>

                {sportId == 1 && (
                  <View style={styles.inputGroup}>
                    <TextInput style={styles.input} placeholder="Overs per match"
                      value={autoConfig.overs} keyboardType="numeric"
                      onChangeText={v => handleAutoChange("overs", v)} />
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.submitBtn, generating && { opacity: 0.6 }]}
                  onPress={handleAutoSubmit}
                  disabled={generating}
                >
                  {generating ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text style={styles.submitBtnText}>⚡ Generate Fixtures</Text>
                  )}
                </TouchableOpacity>
                <View style={{ height: 40 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f9fafb" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 22, fontWeight: "700", color: "#1f2937" },
  toggleWrap: { flexDirection: "row", backgroundColor: "#e5e7eb", borderRadius: 8, padding: 3 },
  toggleBtn: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, gap: 4 },
  toggleBtnActive: { backgroundColor: "#dc2626" },
  toggleBtnText: { fontSize: 12, fontWeight: "600", color: "#6b7280" },
  toggleBtnTextActive: { color: "white" },
  listContainer: { flex: 1, backgroundColor: "white", borderRadius: 8, padding: 12 },
  emptyText: { color: "#6b7280", textAlign: "center", marginTop: 24, fontSize: 15 },
  // Cards
  card: { backgroundColor: "#f3f4f6", borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: "#ef4444" },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardTextWrap: { flex: 1, marginRight: 8 },
  teamName: { fontSize: 14, fontWeight: "600", color: "#1f2937" },
  winnerText: { color: "#16a34a" },
  vsLabel: { fontSize: 11, color: "#9ca3af", marginVertical: 2 },
  fixtureSubtitle: { fontSize: 12, color: "#6b7280", marginTop: 4 },
  fixtureDetail: { fontSize: 11, color: "#9ca3af" },
  groupBadge: { backgroundColor: "#fee2e2", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4, alignSelf: "flex-start" },
  groupBadgeText: { color: "#dc2626", fontSize: 11, fontWeight: "700" },
  editBtn: { backgroundColor: "#dc2626", padding: 6, borderRadius: 6 },
  // Bracket
  bracketRow: { flexDirection: "row", paddingHorizontal: 4, gap: 16 },
  bracketColumn: { width: 220 },
  bracketColumnTitle: { fontSize: 14, fontWeight: "700", color: "#dc2626", marginBottom: 10, borderBottomWidth: 1, borderColor: "#e5e7eb", paddingBottom: 6 },
  // FABs
  fabContainer: { position: "absolute", bottom: 24, right: 20, alignItems: "flex-end", gap: 10 },
  fabSecondary: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "white", borderWidth: 2, borderColor: "#dc2626", borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, elevation: 4 },
  fabSecondaryText: { color: "#dc2626", fontWeight: "700", fontSize: 14 },
  fab: { backgroundColor: "#dc2626", width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", elevation: 6 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 16 },
  modalContent: { backgroundColor: "white", borderRadius: 16, padding: 20, maxHeight: "90%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#1f2937" },
  formScroll: { marginTop: 4 },
  teamInfoBanner: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12 },
  teamInfoText: { color: "#b91c1c", fontSize: 13 },
  vsRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  vsText: { fontWeight: "700", color: "#dc2626", fontSize: 14 },
  inputGroup: { marginBottom: 14 },
  rowHalf: { flexDirection: "row", marginBottom: 14 },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 11, backgroundColor: "#f9fafb", color: "#1f2937", fontSize: 14 },
  label: { fontSize: 12, color: "#6b7280", fontWeight: "600", marginBottom: 4 },
  submitBtn: { backgroundColor: "#dc2626", padding: 14, borderRadius: 12, alignItems: "center", marginTop: 6 },
  submitBtnText: { color: "white", fontWeight: "700", fontSize: 15 },
  // Picker
  pickerButton: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 11, backgroundColor: "#f9fafb", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pickerText: { color: "#1f2937", fontSize: 14, flex: 1 },
  pickerPlaceholder: { color: "#9ca3af", fontSize: 14, flex: 1 },
  pickerModalContent: { backgroundColor: "white", borderRadius: 16, padding: 20, maxHeight: "60%", marginHorizontal: 0 },
  pickerModalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14, borderBottomWidth: 1, borderColor: "#f3f4f6", paddingBottom: 10 },
  pickerModalTitle: { fontSize: 17, fontWeight: "700", color: "#1f2937" },
  pickerOption: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderColor: "#f3f4f6" },
  pickerOptionText: { fontSize: 15, color: "#374151" },
  pickerOptionSelected: { color: "#dc2626", fontWeight: "700" },
});
