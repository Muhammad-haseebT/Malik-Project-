import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getTeamsByTournamentId,
  getMyTeamByTournamentIdAndPlayerId,
  createTeam,
  createTeamRequest,
} from '../api/teamApi';
import { GetAllPlayers } from '../api/accountsApi';
import { createPlayerRequest } from '../api/playerRequestApi';
import { getData } from '../utils/storage';
import LoadingSpinner from './LoadingSpinner';

const TournamentTeams = ({ tournamentId }) => {
  const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'myTeam'
  const [loading, setLoading] = useState(false);
  const [teams, setTeams] = useState([]);
  const [myTeam, setMyTeam] = useState(null);
  const [players, setPlayers] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [user, setUser] = useState(null);

  // Initial User Fetch
  useEffect(() => {
    const fetchUser = async () => {
      const userData = await getData('account');
      setUser(userData);
    };
    fetchUser();
  }, []);

  // Fetch Data based on active tab
  useEffect(() => {
    if (!tournamentId || !user) return;

    const loadData = async () => {
      setLoading(true);
      try {
        if (activeTab === 'teams') {
          const res = await getTeamsByTournamentId(tournamentId);
          setTeams(res ?? []);
        } else {
          const res = await getMyTeamByTournamentIdAndPlayerId(
            tournamentId,
            user.playerId,
          );
          setMyTeam(res ?? null);
          if (res) {
            // Only fetch players if user has a team, for adding members
            const playersRes = await GetAllPlayers(tournamentId);
            setPlayers(playersRes || []);
          }
        }
      } catch (error) {
        console.error('Error loading team data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [tournamentId, activeTab, user]);

  // Filtered Players for Search
  const filteredPlayers = useMemo(() => {
    if (!searchText.trim()) return [];
    const lowerSearch = searchText.toLowerCase();
    return players.filter(p => {
      const inTeam = myTeam?.players?.some(tp => tp.playerId === p.playerId);
      return (
        !inTeam &&
        (p.name.toLowerCase().includes(lowerSearch) ||
          p.username.toLowerCase().includes(lowerSearch))
      );
    });
  }, [searchText, players, myTeam]);

  const handleCreateTeam = async () => {
    if (!newTeamName.trim()) {
      Alert.alert('Error', 'Please enter a team name.');
      return;
    }
    try {
      setLoading(true);
      await createTeam({ name: newTeamName }, user.playerId, tournamentId);
      Alert.alert('Success', 'Team created successfully!');
      setCreateModalVisible(false);
      setNewTeamName('');
      // Refresh data
      setActiveTab('myTeam'); // Switch to myTeam view to see the new team
      const res = await getMyTeamByTournamentIdAndPlayerId(
        tournamentId,
        user.playerId,
      );
      setMyTeam(res ?? null);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to create team.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlayer = async player => {
    try {
      setLoading(true);
      await createPlayerRequest({
        playerId: player.playerId || player.id,
        teamId: myTeam.teamId,
        tournamentId: tournamentId,
      });
      Alert.alert('Success', 'Player request sent!');
      setSearchText('');
    } catch (error) {
      console.error(error);
      const errorMsg = error.response?.data?.error || 'Failed to send request.';
      Alert.alert('Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSendTeamRequest = async () => {
    try {
      setLoading(true);
      await createTeamRequest({
        teamId: myTeam.teamId,
        tournamentId: tournamentId,
        playerId: user.playerId,
      });
      Alert.alert('Success', 'Team request sent to Admin!');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to send team request.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !createModalVisible) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'myTeam' && styles.activeTab]}
          onPress={() => setActiveTab('myTeam')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'myTeam' && styles.activeTabText,
            ]}
          >
            My Team
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'teams' && styles.activeTab]}
          onPress={() => setActiveTab('teams')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'teams' && styles.activeTabText,
            ]}
          >
            All Teams
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === 'teams' ? (
          <FlatList
            data={teams}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.teamCard}>
                <Text style={styles.teamName}>{item.name}</Text>
                <Text style={styles.teamStatus}>{item.status || 'Active'}</Text>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No teams registered yet.</Text>
            }
          />
        ) : myTeam ? (
          <View style={{ flex: 1 }}>
            {/* My Team Info */}
            <View style={styles.myTeamHeader}>
              <View>
                <Text style={styles.myTeamLabel}>My Team</Text>
                <Text style={styles.myTeamName}>{myTeam.teamName}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      myTeam.teamStatus === 'APPROVED' ? '#dcfce7' : '#fee2e2',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        myTeam.teamStatus === 'APPROVED'
                          ? '#166534'
                          : '#991b1b',
                    },
                  ]}
                >
                  {myTeam.teamStatus}
                </Text>
              </View>
            </View>

            {/* Add Player Search */}
            <Text style={styles.sectionHeader}>Add Players</Text>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search player by name or username..."
                value={searchText}
                onChangeText={setSearchText}
              />
              {searchText.length > 0 && (
                <View style={styles.searchResults}>
                  {filteredPlayers.length > 0 ? (
                    filteredPlayers.map(player => (
                      <TouchableOpacity
                        key={player.id || player.playerId}
                        style={styles.playerResult}
                        onPress={() => handleAddPlayer(player)}
                      >
                        <View>
                          <Text style={styles.resultName}>{player.name}</Text>
                          <Text style={styles.resultUser}>
                            @{player.username}
                          </Text>
                        </View>
                        <Icon name="add-circle" size={24} color="#dc2626" />
                      </TouchableOpacity>
                    ))
                  ) : (
                    <Text style={styles.noResults}>No players found.</Text>
                  )}
                </View>
              )}
            </View>

            {/* Player List */}
            <Text style={styles.sectionHeader}>Roster</Text>
            <FlatList
              data={myTeam.players || []}
              keyExtractor={item =>
                item.id?.toString() || Math.random().toString()
              }
              renderItem={({ item }) => (
                <View style={styles.rosterRow}>
                  <Text style={styles.rosterName}>{item.name}</Text>
                  <Text style={styles.rosterStatus}>{item.status}</Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No players in roster.</Text>
              }
            />

            <TouchableOpacity
              style={styles.requestButton}
              onPress={handleSendTeamRequest}
            >
              <Text style={styles.requestButtonText}>
                Send Team Approval Request
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noTeamContainer}>
            <Icon name="people" size={64} color="#d1d5db" />
            <Text style={styles.noTeamText}>
              You don't have a team in this tournament yet.
            </Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setCreateModalVisible(true)}
            >
              <Text style={styles.createButtonText}>Create Team</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* FAB for Create Team - Visible if no myTeam */}
      {!myTeam && !loading && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setCreateModalVisible(true)}
        >
          <Icon name="add" size={30} color="white" />
        </TouchableOpacity>
      )}

      {/* Create Team Modal */}
      <Modal
        transparent={true}
        visible={createModalVisible}
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Team</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter Team Name"
              value={newTeamName}
              onChangeText={setNewTeamName}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setCreateModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmit}
                onPress={handleCreateTeam}
              >
                <Text style={styles.modalSubmitText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 12,
    margin: 8,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#dc2626',
  },
  tabText: {
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: 'white',
  },
  content: {
    flex: 1,
    padding: 12,
  },
  teamCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  teamStatus: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  emptyText: {
    textAlign: 'center',
    padding: 20,
    color: '#9ca3af',
  },
  noTeamContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noTeamText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginVertical: 16,
  },
  createButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  createButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  myTeamHeader: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  myTeamLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  myTeamName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#374151',
  },
  searchContainer: {
    marginBottom: 16,
    zIndex: 10,
  },
  searchInput: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchResults: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginTop: 4,
    elevation: 4,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  playerResult: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultName: {
    fontSize: 14,
    fontWeight: '600',
  },
  resultUser: {
    fontSize: 12,
    color: '#9ca3af',
  },
  noResults: {
    padding: 12,
    textAlign: 'center',
    color: '#9ca3af',
  },
  rosterRow: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  rosterName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  rosterStatus: {
    fontSize: 12,
    color: '#6b7280',
  },
  requestButton: {
    backgroundColor: '#1f2937',
    padding: 16,
    borderRadius: 24,
    alignItems: 'center',
    marginTop: 12,
  },
  requestButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  modalCancelText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  modalSubmit: {
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  modalSubmitText: {
    color: 'white',
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#dc2626',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    zIndex: 999,
  },
});

export default TournamentTeams;
