import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Modal, StyleSheet, Alert, ActivityIndicator, Image } from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getTeamsByTournamentId,
  getMyTeamByTournamentIdAndAccountId,
  createTeam,
  reuseTeam,
  getPlayerTeamHistory,
} from "../../../api/teamApi";
import { GetAllPlayers } from "../../../api/accountsApi";
import Loading from "../../common/LoadingSpinner";
import { createPlayerRequest, removePlayerFromTeam } from "../../../api/playerRequestApi";
import { createTeamRequest } from "../../../api/teamApi";
import TeamDetailSheet from "./TeamDetailSheet";

/** Player row with optional remove button (only shown to team creator) */
export const PlayerRow = ({ player, canRemove, onRemove }) => (
  <View style={styles.playerRow}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {player.profilePhotoUrl ? (
        <Image source={{ uri: player.profilePhotoUrl }} style={styles.playerAvatar} />
      ) : (
        <View style={[styles.playerAvatar, styles.playerAvatarFallback]}>
          <Text style={styles.playerAvatarText}>{player.name?.[0]?.toUpperCase() || '?'}</Text>
        </View>
      )}
      <Text style={styles.playerName}>{player.name}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={styles.playerStatus}>{player.status}</Text>
      {canRemove && (
        <TouchableOpacity
          onPress={() => onRemove(player.playerId || player.id)}
          style={styles.removeBtn}
        >
          <Icon name="x" size={14} color="#ef4444" />
        </TouchableOpacity>
      )}
    </View>
  </View>
);

// ─── Reuse Team Modal ─────────────────────────────────────────────────────────
const ReuseTeamModal = ({ tournamentId, onClose, onSuccess }) => {
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [histLoading, setHistLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const raw = await AsyncStorage.getItem('account');
        if (!raw) return;
        const acc = JSON.parse(raw);
        if (!acc?.playerId) return;
        const res = await getPlayerTeamHistory(acc.playerId);
        setHistory(res.data || []);
      } catch (err) {
        console.error('Failed to fetch team history:', err);
      } finally {
        setHistLoading(false);
      }
    };
    fetch();
  }, []);

  const handleReuse = async () => {
    setConfirming(true);
    try {
      const raw = await AsyncStorage.getItem('account');
      const acc = JSON.parse(raw);
      const res = await reuseTeam({
        sourceTeamId: selected.teamId,
        targetTournamentId: tournamentId,
        creatorPlayerId: acc.playerId,
      });
      Alert.alert('Success', `Team reused! ${res.data?.invitesSent ?? 0} players invited.`);
      onSuccess();
      onClose();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || err.response?.data || 'Failed to reuse team');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={reuseStyles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={reuseStyles.sheet}>
        <View style={reuseStyles.handle} />
        <TouchableOpacity style={reuseStyles.closeBtn} onPress={onClose}>
          <Icon name="x" size={20} color="#6b7280" />
        </TouchableOpacity>
        <Text style={reuseStyles.title}>🔄 Reuse Existing Team</Text>

        {histLoading ? (
          <ActivityIndicator size="large" color="#dc2626" style={{ marginTop: 32 }} />
        ) : selected ? (
          <View style={reuseStyles.confirmBox}>
            <View style={reuseStyles.selectedCard}>
              <Text style={reuseStyles.selectedName}>{selected.teamName}</Text>
              <Text style={reuseStyles.selectedMeta}>{selected.tournamentName}</Text>
              <Text style={reuseStyles.selectedMeta}>{selected.playerCount} players will be invited</Text>
            </View>
            <Text style={reuseStyles.captainNote}>You will be automatically approved as Captain</Text>
            <View style={reuseStyles.confirmBtns}>
              <TouchableOpacity style={reuseStyles.backBtn} onPress={() => setSelected(null)}>
                <Text style={reuseStyles.backBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[reuseStyles.confirmBtn, confirming && { opacity: 0.6 }]}
                onPress={handleReuse}
                disabled={confirming}
              >
                {confirming
                  ? <ActivityIndicator color="white" />
                  : <Text style={reuseStyles.confirmBtnText}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : history.length === 0 ? (
          <Text style={reuseStyles.empty}>No previous teams found.</Text>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {history.map((t) => (
              <TouchableOpacity
                key={String(t.teamId)}
                style={reuseStyles.historyItem}
                onPress={() => setSelected(t)}
              >
                <View>
                  <Text style={reuseStyles.histName}>{t.teamName}</Text>
                  <Text style={reuseStyles.histMeta}>{t.tournamentName}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={reuseStyles.histSport}>{t.sport}</Text>
                  <Text style={reuseStyles.histCount}>{t.playerCount} members</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};


export default function TournamentTeams({ tournamentId, onCreateTeam, sportId }) {
  const [tab, setTab] = useState("teams");
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [reuseModalOpen, setReuseModalOpen] = useState(false);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [form, setForm] = useState({ name: "" });
  const [myTeam, setMyTeam] = useState(null);
  const [playerText, setPlayerText] = useState("");
  const [isPlayer, setIsPlayer] = useState(false);
  const [accountId, setAccountId] = useState(null);
  const [accountPlayerId, setAccountPlayerId] = useState(null);

  // isCreator: current player is the team creator
  const isCreator = myTeam?.creatorPlayerId === accountPlayerId || myTeam?.creatorId === accountId;
  const canEdit = isCreator && (myTeam?.teamStatus === "DRAFT" || myTeam?.teamStatus === "REJECTED");

  const fetchedRef = useRef({
    teams: false,
    myTeam: false,
    players: false,
  });

  const filteredPlayers = useMemo(() => {
    const t = playerText.trim().toLowerCase();
    if (!t) return [];

    return (players || []).filter((p) => {
      const displayName = (p.name || "").toLowerCase();
      const displayUsername = (p.username || "").toLowerCase();

      const isAlreadyInTeam = (myTeam?.players || []).some(
        (teamPlayer) => teamPlayer.playerId === p.playerId,
      );

      const matchesSearch =
        displayName.includes(t) || displayUsername.includes(t);
      return matchesSearch && !isAlreadyInTeam;
    });
  }, [playerText, players, myTeam]);

  const selectedPlayer = useMemo(() => {
    const t = playerText.trim().toLowerCase();
    return (players || []).find((p) => {
      const displayName = p.name || "";
      const displayUsername = p.username || "";
      return `${displayName} (${displayUsername})`.toLowerCase() === t;
    });
  }, [playerText, players]);

  const selectedPlayerId = selectedPlayer?.playerId || selectedPlayer?.id || "";

  const fetchTeams = useCallback(async () => {
    if (fetchedRef.current.teams) return;

    try {
      fetchedRef.current.teams = true;
      const res = await getTeamsByTournamentId(tournamentId);
      setTeams(res ?? []);
    } catch (e) {
      console.error("Error fetching teams:", e);
      setTeams([]);
      fetchedRef.current.teams = false;
    }
  }, [tournamentId]);

  const fetchPlayers = useCallback(async () => {
    if (fetchedRef.current.players) return;

    try {
      fetchedRef.current.players = true;
      const res = await GetAllPlayers(tournamentId);
      setPlayers(res || []);
    } catch (e) {
      console.error("Error fetching players:", e);
      setPlayers([]);
      Alert.alert("Error", "Failed to load players");
      fetchedRef.current.players = false;
    }
  }, [tournamentId]);

  const fetchMyTeam = useCallback(async () => {
    try {
      const accountStr = await AsyncStorage.getItem("account");
      if (!accountStr) {
        setMyTeam(null);
        return;
      }
      const parsed = JSON.parse(accountStr);
      const id = parsed.id;
      const pid = parsed.playerId;
      const role = parsed.role?.toUpperCase();
      setIsPlayer(role === "PLAYER" || role === "ADMIN");
      setAccountId(id);
      setAccountPlayerId(pid);

      if (!id) { setMyTeam(null); return; }

      const res = await getMyTeamByTournamentIdAndAccountId(tournamentId, id);
      setMyTeam(res ?? null);
      if (res && !fetchedRef.current.players) await fetchPlayers();
    } catch (e) {
      if (e?.response?.status !== 404) console.error("Error fetching my team:", e);
      setMyTeam(null);
    }
  }, [tournamentId, fetchPlayers]);

  useEffect(() => {
    if (!tournamentId) return;

    const loadData = async () => {
      try {
        setLoading(true);

        if (tab === "teams") {
          await fetchTeams();
        } else {
          await fetchMyTeam();
        }
      } catch (e) {
        console.error("Error loading tournament data:", e);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [tournamentId, tab, fetchTeams, fetchMyTeam]);

  useEffect(() => {
    fetchedRef.current = {
      teams: false,
      myTeam: false,
      players: false,
    };
    setPlayers([]);
    setMyTeam(null);
    setTeams([]);
  }, [tournamentId]);

  const handleCreateTeam = async () => {
    try {
      const accountStr = await AsyncStorage.getItem("account");
      const playerId = JSON.parse(accountStr).playerId;
      const res = await createTeam(form, playerId, tournamentId);
      Alert.alert("Success", "Team created successfully");

      setTeams([...teams, res]);
      setCreateModalOpen(false);

      fetchedRef.current.myTeam = false;
      fetchedRef.current.teams = false;
      await fetchMyTeam();
    } catch (e) {
      console.error(
        "Error creating team:",
        e.response?.data?.error || "Error creating team",
      );
      Alert.alert("Error", e.response?.data?.error || "Error creating team");
    }
  };

  const handlePlusClick = async () => {
    if (!selectedPlayerId) {
      Alert.alert("Error", "Please select a player from dropdown list");
      return;
    }

    const playerRequest = {
      playerId: selectedPlayerId,
      teamId: myTeam.teamId,
      tournamentId: tournamentId,
      us: "",
    };

    try {
      setLoading(true);
      await createPlayerRequest(playerRequest);
      Alert.alert("Success", "Player request sent successfully");
      setPlayerText("");

      await fetchMyTeam();
    } catch (e) {
      console.error("Error creating player request:", e);
      Alert.alert("Error", e.response?.data?.error || "Error creating player request");
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePlayer = async (playerId) => {
    Alert.alert(
      'Remove Player',
      'Are you sure you want to remove this player from the team?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await removePlayerFromTeam(myTeam.teamId, playerId);
              Alert.alert('Success', 'Player removed');
              fetchedRef.current.myTeam = false;
              await fetchMyTeam();
            } catch (err) {
              Alert.alert('Error', err.response?.data || 'Failed to remove player');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSendRequest = async () => {
    try {
      setLoading(true);
      const accountStr = await AsyncStorage.getItem("account");
      await createTeamRequest({
        teamId: myTeam.teamId,
        tournamentId: tournamentId,
        playerId: JSON.parse(accountStr).playerId,
      });
      Alert.alert("Success", "Team request sent successfully");
      setPlayerText("");

      await fetchMyTeam();
    } catch (e) {
      console.error("Error creating team request:", e);
      Alert.alert("Error", e.response?.data?.error || "Error creating team request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {loading && <Loading />}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, tab === "myTeam" ? styles.tabButtonActive : styles.tabButtonInactive]}
          onPress={() => setTab("myTeam")}
        >
          <Text style={[styles.tabText, tab === "myTeam" ? styles.tabTextActive : styles.tabTextInactive]}>My Team</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, tab === "teams" ? styles.tabButtonActive : styles.tabButtonInactive]}
          onPress={() => setTab("teams")}
        >
          <Text style={[styles.tabText, tab === "teams" ? styles.tabTextActive : styles.tabTextInactive]}>Teams</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {tab === "myTeam" ? (
        myTeam ? (
          <View style={styles.flex1}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
              {/* Team card */}
              <View style={styles.teamCard}>
                <Text style={styles.teamCardLabel}>My Team</Text>
                <Text style={styles.teamCardName}>{myTeam.teamName}</Text>
                <Text style={styles.teamCardStatus}>{myTeam.teamStatus}</Text>
              </View>

              {/* Search + plus */}
              <View style={[styles.searchContainer, { zIndex: 1000 }]}>
                <View style={styles.searchInputContainer}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Type player name or username..."
                    value={playerText}
                    onChangeText={setPlayerText}
                  />

                  {/* Dropdown */}
                  {playerText.trim() !== "" && filteredPlayers.length > 0 && !selectedPlayer && (
                    <View style={styles.dropdown}>
                      <ScrollView style={styles.dropdownScroll} nestedScrollEnabled={true}>
                        {filteredPlayers.map((player) => {
                          const displayName = player.name || "Unknown";
                          const displayUsername = player.username || "";

                          return (
                            <TouchableOpacity
                              key={player.playerId || player.id}
                              style={styles.dropdownItem}
                              onPress={() => setPlayerText(`${displayName} (${displayUsername})`)}
                            >
                              <Text style={styles.dropdownItemTextName}>{displayName}</Text>
                              <Text style={styles.dropdownItemTextDot}> • </Text>
                              <Text style={styles.dropdownItemTextUsername}>{displayUsername}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* No results message */}
                  {playerText.trim() !== "" && filteredPlayers.length === 0 && !selectedPlayer && (
                    <View style={styles.dropdown}>
                      <Text style={styles.noResultsText}>No players found or all players already in team</Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.plusButton, !selectedPlayerId && styles.plusButtonDisabled]}
                  onPress={handlePlusClick}
                  disabled={!selectedPlayerId}
                >
                  <Icon name="plus" size={24} color="white" />
                </TouchableOpacity>
              </View>

              {/* Players */}
              <View style={[styles.playersList, { zIndex: 1 }]}>
                {(myTeam.players ?? []).map((p) => (
                  <PlayerRow
                    key={p.id || p.playerId}
                    player={p}
                    canRemove={canEdit && (p.playerId || p.id) !== accountPlayerId}
                    onRemove={handleRemovePlayer}
                  />
                ))}
              </View>
            </ScrollView>

            <View style={styles.bottomButtonContainer}>
              <TouchableOpacity style={styles.sendRequestButton} onPress={handleSendRequest}>
                <Text style={styles.sendRequestButtonText}>Send Request</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.centerAddContainer}>
            {accountId ? (
              <View style={styles.createReuseContainer}>
                <TouchableOpacity
                  style={styles.bigAddButton}
                  onPress={() => setCreateModalOpen(true)}
                >
                  <Icon name="plus" size={28} color="white" />
                  <Text style={styles.bigAddButtonText}>Create New Team</Text>
                </TouchableOpacity>
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.dividerLine} />
                </View>
                <TouchableOpacity
                  style={styles.reuseButton}
                  onPress={() => setReuseModalOpen(true)}
                >
                  <Text style={styles.reuseButtonText}>🔄 Reuse Old Team</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ alignItems: 'center' }}>
                <Icon name="users" size={64} color="#d1d5db" />
                <Text style={{ color: '#6b7280', marginTop: 16 }}>Log in to create a team</Text>
              </View>
            )}
          </View>
        )
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {teams.map((team) => (
            <TouchableOpacity 
              key={team.id} 
              style={styles.teamListItem}
              onPress={() => setSelectedTeam(team)}
            >
              <Text style={styles.teamListText}>{team.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {selectedTeam && (
        <TeamDetailSheet
          team={selectedTeam}
          tournamentId={tournamentId}
          sportId={sportId}
          onClose={() => setSelectedTeam(null)}
        />
      )}

      <Modal visible={createModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeIcon}
              onPress={() => setCreateModalOpen(false)}
            >
              <Icon name="x" size={24} color="#6b7280" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Create New Team</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Enter Team Name"
              value={form.name}
              onChangeText={(text) => setForm({ ...form, name: text })}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateTeam}
              >
                <Text style={styles.createButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reuse Team Modal */}
      {reuseModalOpen && (
        <ReuseTeamModal
          tournamentId={tournamentId}
          onClose={() => setReuseModalOpen(false)}
          onSuccess={() => {
            fetchedRef.current.myTeam = false;
            fetchMyTeam();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  flex1: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#dc2626',
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#dc2626',
  },
  tabButtonInactive: {
    backgroundColor: '#e5e7eb',
  },
  tabText: {
    fontWeight: '600',
  },
  tabTextActive: {
    color: 'white',
  },
  tabTextInactive: {
    color: '#374151',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80, // Space for bottom button
  },
  teamCard: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dc2626',
    marginBottom: 16,
  },
  teamCardLabel: {
    fontSize: 14,
    color: '#4b5563',
  },
  teamCardName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginVertical: 4,
  },
  teamCardStatus: {
    fontSize: 14,
    color: '#4b5563',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  searchInputContainer: {
    flex: 1,
    position: 'relative',
  },
  searchInput: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#dc2626',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dropdownScroll: {
    maxHeight: 192,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemTextName: {
    fontWeight: '500',
    color: '#1f2937',
  },
  dropdownItemTextDot: {
    color: '#9ca3af',
  },
  dropdownItemTextUsername: {
    fontSize: 14,
    color: '#6b7280',
  },
  noResultsText: {
    padding: 12,
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  plusButton: {
    backgroundColor: '#dc2626',
    borderRadius: 9999,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    marginTop: 2,
  },
  plusButtonDisabled: {
    opacity: 0.5,
  },
  playersList: {
    gap: 12,
  },
  playerRow: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  playerName: {
    fontWeight: '500',
    color: '#1f2937',
  },
  playerStatus: {
    fontSize: 14,
    color: '#374151',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'transparent',
  },
  sendRequestButton: {
    backgroundColor: '#dc2626',
    borderRadius: 9999,
    padding: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  sendRequestButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  centerAddContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamListItem: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dc2626',
    marginBottom: 8,
  },
  teamListText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  closeIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1f2937',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  createButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  createButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  // Player avatar in row
  playerAvatar: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden' },
  playerAvatarFallback: { backgroundColor: '#fee2e2', alignItems: 'center', justifyContent: 'center' },
  playerAvatarText: { fontSize: 12, fontWeight: '700', color: '#dc2626' },
  removeBtn: {
    backgroundColor: '#fef2f2', borderRadius: 12, padding: 4,
    borderWidth: 1, borderColor: '#fecaca',
  },
  // Create / Reuse container
  createReuseContainer: { width: '85%', alignItems: 'stretch', gap: 12 },
  bigAddButton: {
    backgroundColor: '#dc2626',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bigAddButtonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#e5e7eb' },
  dividerText: { color: '#9ca3af', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  reuseButton: {
    borderWidth: 2, borderColor: '#dc2626', borderRadius: 16,
    paddingVertical: 14, paddingHorizontal: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  reuseButtonText: { color: '#dc2626', fontWeight: '700', fontSize: 16 },
});

// ─── ReuseTeamModal Styles ────────────────────────────────────────────────────
const reuseStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: '80%', paddingHorizontal: 20, paddingBottom: 32, paddingTop: 12,
    elevation: 12,
  },
  handle: { width: 44, height: 4, backgroundColor: '#e5e7eb', borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  closeBtn: { position: 'absolute', top: 16, right: 16, padding: 4 },
  title: { fontSize: 20, fontWeight: '700', color: '#1f2937', marginBottom: 16 },
  empty: { textAlign: 'center', color: '#9ca3af', fontSize: 14, marginTop: 32 },
  historyItem: {
    backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 14, padding: 14, marginBottom: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  histName: { fontSize: 15, fontWeight: '700', color: '#1f2937' },
  histMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  histSport: { fontSize: 11, fontWeight: '700', color: '#dc2626', textTransform: 'uppercase' },
  histCount: { fontSize: 10, color: '#9ca3af', marginTop: 2 },
  confirmBox: { gap: 14 },
  selectedCard: {
    backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca',
    borderRadius: 14, padding: 16,
  },
  selectedName: { fontSize: 16, fontWeight: '700', color: '#1f2937' },
  selectedMeta: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  captainNote: { fontSize: 12, color: '#9ca3af', textAlign: 'center', fontStyle: 'italic' },
  confirmBtns: { flexDirection: 'row', gap: 12 },
  backBtn: {
    flex: 1, borderWidth: 1, borderColor: '#d1d5db',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  backBtnText: { color: '#374151', fontWeight: '700' },
  confirmBtn: {
    flex: 1, backgroundColor: '#dc2626',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  confirmBtnText: { color: 'white', fontWeight: '700' },
});

