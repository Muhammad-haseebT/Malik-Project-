import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getMatchesByTournamentId,
  createMatch,
  updateMatch,
} from '../api/matchApi';
import { getTeamsByTournamentId } from '../api/teamApi';
import LoadingSpinner from './LoadingSpinner';

const TournamentFixtures = ({ tournamentId }) => {
  const [loading, setLoading] = useState(false);
  const [fixtures, setFixtures] = useState([]);
  const [teams, setTeams] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  // Form State
  const [form, setForm] = useState({
    team1Id: '',
    team2Id: '',
    scorerId: '',
    venue: '',
    date: new Date().toISOString().split('T')[0],
    time: '14:00',
    overs: '20',
    tournamentId: tournamentId,
  });
  const [matchId, setMatchId] = useState(null);

  const venues = [
    'DPS Rawalpindi',
    'BIIT Ground',
    'Shahbaz Sharif Complex',
    'Post Graduate College Ground',
  ];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [matchesRes, teamsRes] = await Promise.all([
        getMatchesByTournamentId(tournamentId),
        getTeamsByTournamentId(tournamentId),
      ]);
      setFixtures(matchesRes || []);
      setTeams(teamsRes || []);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load fixtures.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tournamentId) fetchData();
  }, [tournamentId]);

  const handleOpenCreate = () => {
    setIsEdit(false);
    setForm({
      team1Id: teams.length > 0 ? teams[0].id : '',
      team2Id: teams.length > 1 ? teams[1].id : '',
      venue: venues[0],
      date: new Date().toISOString().split('T')[0],
      time: '14:00',
      overs: '20',
      tournamentId: tournamentId,
    });
    setModalVisible(true);
  };

  const handleOpenEdit = fixture => {
    setIsEdit(true);
    setMatchId(fixture.id);
    setForm({
      team1Id: fixture.team1Id,
      team2Id: fixture.team2Id,
      venue: fixture.venue,
      date: fixture.date,
      time: fixture.time,
      overs: fixture.overs?.toString(),
      tournamentId: tournamentId,
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      if (isEdit) {
        await updateMatch(form, matchId);
        Alert.alert('Success', 'Fixture updated.');
      } else {
        await createMatch(form);
        Alert.alert('Success', 'Fixture created.');
      }
      setModalVisible(false);
      fetchData();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Operation failed.');
    }
  };

  const FixtureCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.matchTitle}>
          {item.team1Name} vs {item.team2Name}
        </Text>
        <TouchableOpacity onPress={() => handleOpenEdit(item)}>
          <Icon name="create-outline" size={20} color="#dc2626" />
        </TouchableOpacity>
      </View>
      <View style={styles.cardDetails}>
        <Text style={styles.detailText}>
          <Icon name="calendar" /> {item.date} | {item.time}
        </Text>
        <Text style={styles.detailText}>
          <Icon name="location" /> {item.venue}
        </Text>
        <Text style={styles.detailText}>
          <Icon name="stopwatch" /> {item.overs} Overs
        </Text>
      </View>
    </View>
  );

  if (loading && !modalVisible) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fixtures</Text>
        <TouchableOpacity style={styles.addButton} onPress={handleOpenCreate}>
          <Icon name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={fixtures}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => <FixtureCard item={item} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No fixtures scheduled.</Text>
        }
        contentContainerStyle={{ paddingBottom: 80 }}
      />

      <Modal
        transparent={true}
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {isEdit ? 'Update Fixture' : 'New Fixture'}
            </Text>

            <ScrollView>
              <Text style={styles.label}>Team 1</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={form.team1Id}
                  onValueChange={itemValue =>
                    setForm({ ...form, team1Id: itemValue })
                  }
                >
                  {teams.map(t => (
                    <Picker.Item key={t.id} label={t.name} value={t.id} />
                  ))}
                </Picker>
              </View>

              <Text style={styles.label}>Team 2</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={form.team2Id}
                  onValueChange={itemValue =>
                    setForm({ ...form, team2Id: itemValue })
                  }
                >
                  {teams.map(t => (
                    <Picker.Item key={t.id} label={t.name} value={t.id} />
                  ))}
                </Picker>
              </View>

              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={form.venue}
                  onValueChange={itemValue =>
                    setForm({ ...form, venue: itemValue })
                  }
                >
                  {venues.map(v => (
                    <Picker.Item key={v} label={v} value={v} />
                  ))}
                </Picker>
              </View>

              <Text style={styles.label}>Scorer ID</Text>
              <TextInput
                style={styles.input}
                value={form.scorerId}
                onChangeText={text => setForm({ ...form, scorerId: text })}
                placeholder="Optional"
              />

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.input}
                    value={form.date}
                    onChangeText={text => setForm({ ...form, date: text })}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Time</Text>
                  <TextInput
                    style={styles.input}
                    value={form.time}
                    onChangeText={text => setForm({ ...form, time: text })}
                  />
                </View>
              </View>

              <Text style={styles.label}>Overs</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={form.overs}
                onChangeText={text => setForm({ ...form, overs: text })}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
              >
                <Text style={styles.submitButtonText}>
                  {isEdit ? 'Update' : 'Create'}
                </Text>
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
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  addButton: {
    backgroundColor: '#dc2626',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  matchTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  cardDetails: {
    gap: 4,
  },
  detailText: {
    fontSize: 14,
    color: '#6b7280',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#1f2937',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
    color: '#1f2937',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  cancelButtonText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 24,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default TournamentFixtures;
