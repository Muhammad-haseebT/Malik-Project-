import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getSeasons, createSeason } from '../api/seasonApi';
import { getData } from '../utils/storage';
import LoadingSpinner from '../components/common/LoadingSpinner';

const SeasonsScreen = () => {
  const navigation = useNavigation();
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const fetchSeasons = async () => {
    setLoading(true);
    try {
      const data = await getSeasons();
      setSeasons(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeasons();
    getData('account').then(acc => {
      setIsAdmin(acc?.role?.toUpperCase() === 'ADMIN');
    });
  }, []);

  const handleCreateSeason = async () => {
    if (!newSeasonName.trim()) {
      Alert.alert('Error', 'Please enter a season name');
      return;
    }

    try {
      const account = await getData('account');
      const username = account ? account.username : 'Guest';

      await createSeason({ name: newSeasonName, username });
      Alert.alert('Success', 'Season created successfully!');
      setCreateModalOpen(false);
      setNewSeasonName('');
      fetchSeasons();
    } catch (error) {
      Alert.alert('Error', 'Failed to create season');
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate('TournamentDetail', {
          seasonID: item.id,
          seasonName: item.name,
        })
      }
    >
      <Text style={styles.cardText}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>Seasons</Text>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={seasons}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
        />
      )}

      {isAdmin && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setCreateModalOpen(true)}
        >
          <Icon name="add" size={30} color="white" />
        </TouchableOpacity>
      )}

      {/* Create Modal */}
      <Modal visible={createModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setCreateModalOpen(false)}
            >
              <Icon name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Create New Season</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter Season Name"
              value={newSeasonName}
              onChangeText={setNewSeasonName}
            />
            <TouchableOpacity
              style={styles.createButton}
              onPress={handleCreateSeason}
            >
              <Text style={styles.createButtonText}>Create</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#dc2626',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
    elevation: 5,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
    marginVertical: 20,
  },
  listContent: {
    paddingBottom: 80,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
    alignItems: 'center',
    elevation: 2,
  },
  cardText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#dc2626',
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
    zIndex: 999, // Ensure it's on top
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    width: '80%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
  },
  closeButton: {
    alignSelf: 'flex-end',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: '#dc2626',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default SeasonsScreen;
