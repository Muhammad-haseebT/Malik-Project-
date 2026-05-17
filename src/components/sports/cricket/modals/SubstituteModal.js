import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, ActivityIndicator, Alert } from "react-native";
import { getPlayersByTeamId } from "../../../../api/teamApi";
import config from "../../../../../config";
import axios from "axios";
import Icon from "react-native-vector-icons/Feather";

function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(i => String(i.id) === String(value));
  return (
    <>
      <TouchableOpacity style={styles.pickerButton} onPress={() => setModalVisible(true)}>
        <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? selectedItem.name : placeholder}
        </Text>
        <Icon name="chevron-down" size={20} color="#6b7280" />
      </TouchableOpacity>
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <TouchableOpacity style={styles.pickerModalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="x" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {items.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.pickerOption}
                  onPress={() => {
                    onValueChange(item.id);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[styles.pickerOptionText, String(item.id) === String(value) && styles.pickerOptionTextSelected]}>
                    {item.name}
                  </Text>
                  {String(item.id) === String(value) && <Icon name="check" size={20} color="#dc2626" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

export default function SubstituteModal({
  matchId,
  inningsId,
  team1Id,
  team2Id,
  team1Name,
  team2Name,
  battingTeamId,
  onClose,
  onSuccess,
  availableBatters,
  availableBowlers,
  strikerId,
  nonStrikerId,
  bowlerId,
}) {
  const [subTeam, setSubTeam] = useState("batting"); // "batting" or "bowling"
  const [outPlayerId, setOutPlayerId] = useState("");
  const [inPlayerId, setInPlayerId] = useState("");

  const [team1Players, setTeam1Players] = useState([]);
  const [team2Players, setTeam2Players] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchPlayers() {
      const t1 = await getPlayersByTeamId(team1Id);
      const t2 = await getPlayersByTeamId(team2Id);
      setTeam1Players(t1 || []);
      setTeam2Players(t2 || []);
    }
    fetchPlayers();
  }, [team1Id, team2Id]);

  const bowlingTeamId = String(battingTeamId) === String(team1Id) ? team2Id : team1Id;
  const battingSquad = String(battingTeamId) === String(team1Id) ? team1Players : team2Players;
  const bowlingSquad = String(bowlingTeamId) === String(team1Id) ? team1Players : team2Players;

  const currentBattersIds = new Set(availableBatters.map(b => b.id));
  if (strikerId) currentBattersIds.add(strikerId);
  if (nonStrikerId) currentBattersIds.add(nonStrikerId);

  const currentBowlersIds = new Set(availableBowlers.map(b => b.id));
  if (bowlerId) currentBowlersIds.add(bowlerId);

  const currentPlayers = subTeam === "batting" 
    ? battingSquad.filter(p => currentBattersIds.has(p.id))
    : bowlingSquad.filter(p => currentBowlersIds.has(p.id));

  const availableSubs = subTeam === "batting"
    ? battingSquad.filter(p => !currentBattersIds.has(p.id))
    : bowlingSquad.filter(p => !currentBowlersIds.has(p.id));

  const handleSubstitute = async () => {
    setLoading(true);
    try {
      const BASE_URL = config.BASE_URL;
      const teamId = subTeam === "batting" ? battingTeamId : bowlingTeamId;
      const res = await axios.post(`${BASE_URL}match/${matchId}/substitute`, {
        inningsId,
        outPlayerId: Number(outPlayerId),
        inPlayerId: Number(inPlayerId),
        teamId
      });
      onSuccess(res.data);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", err?.response?.data || "Failed to substitute player");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <Text style={styles.headerTitle}>🔄 Player Substitution</Text>
          
          <View style={styles.teamTabs}>
            <TouchableOpacity 
              style={[styles.tabBtn, subTeam === "batting" ? styles.tabBtnActive : styles.tabBtnInactive]}
              onPress={() => { setSubTeam("batting"); setOutPlayerId(""); setInPlayerId(""); }}
            >
              <Text style={subTeam === "batting" ? styles.tabTextActive : styles.tabTextInactive}>Batting Team</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tabBtn, subTeam === "bowling" ? styles.tabBtnActive : styles.tabBtnInactive]}
              onPress={() => { setSubTeam("bowling"); setOutPlayerId(""); setInPlayerId(""); }}
            >
              <Text style={subTeam === "bowling" ? styles.tabTextActive : styles.tabTextInactive}>Bowling Team</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Player Out (Injured)</Text>
          <View style={styles.pickerContainer}>
            <CustomPicker
              value={outPlayerId}
              onValueChange={setOutPlayerId}
              items={currentPlayers}
              placeholder="Select player..."
            />
          </View>

          <Text style={styles.label}>Substitute In</Text>
          <View style={styles.pickerContainer}>
            <CustomPicker
              value={inPlayerId}
              onValueChange={setInPlayerId}
              items={availableSubs}
              placeholder="Select substitute..."
            />
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.submitBtn, (!outPlayerId || !inPlayerId || loading) && styles.submitBtnDisabled]} 
              onPress={handleSubstitute}
              disabled={!outPlayerId || !inPlayerId || loading}
            >
              {loading ? <ActivityIndicator color="white" /> : <Text style={styles.submitBtnText}>Confirm Sub</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { backgroundColor: 'white', borderRadius: 16, padding: 20, width: '100%', maxWidth: 400, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 16 },
  teamTabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#dc2626' },
  tabBtnInactive: { backgroundColor: '#f3f4f6' },
  tabTextActive: { color: 'white', fontWeight: 'bold' },
  tabTextInactive: { color: '#4b5563', fontWeight: 'bold' },
  label: { fontSize: 12, fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', marginBottom: 4 },
  pickerContainer: { marginBottom: 16 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  cancelBtn: { flex: 1, backgroundColor: '#f3f4f6', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtnText: { color: '#4b5563', fontWeight: 'bold', fontSize: 16 },
  submitBtn: { flex: 1, backgroundColor: '#dc2626', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

  // Picker Styles
  pickerButton: { backgroundColor: 'white', borderWidth: 1, borderColor: '#d1d5db', padding: 12, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerText: { color: '#111827', fontSize: 16, flex: 1 },
  pickerPlaceholder: { color: '#9ca3af', fontSize: 16, flex: 1 },
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  pickerModalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pickerModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827' },
  pickerOption: { paddingVertical: 14, borderBottomWidth: 1, borderColor: '#e5e7eb', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerOptionText: { fontSize: 16, color: '#374151' },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },
});
