import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  SafeAreaView,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';

import axios from 'axios';
import { ip } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Season({ navigation }) {
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [username, setUsername] = useState('');

  // 🔹 Nayi States Modal ke liye
  const [modalVisible, setModalVisible] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState('');

  const [adding, setAdding] = useState(false);

  const fetchSeasons = async () => {
    try {
      const response = await axios.get(`${ip}season/names`);
      setSeasons(response.data);
    } catch (error) {
      console.error('Season Fetch Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const checkUserRole = async () => {
    const role = await AsyncStorage.getItem('role');

    const username = await AsyncStorage.getItem('user_name');
    setUserRole(role);
    setUsername(username);
  };

  useEffect(() => {
    fetchSeasons();
    checkUserRole();
  }, []);

  // 🔹 API call for adding new season
  const handleAddSeason = async () => {
    if (!newSeasonName.trim()) {
      Alert.alert('Error', 'Please enter a season name');
      return;
    }

    setAdding(true);
    try {
      // 1. Fresh username storage se nikalien
      const storedUsername = await AsyncStorage.getItem('username');

      if (!storedUsername) {
        Alert.alert('Error', 'User session expired. Please login again.');
        return;
      }
      Alert.alert('Debug', `Username from storage: ${storedUsername}`);
      // 2. API Call (Agar aapka backend PATH mang raha hai to niche wala use karein)
      // lekin aksar standard POST aise hoti hai:
      const response = await axios.post(`${ip}season`, {
        name: newSeasonName,
        username: storedUsername,
      });

      /* NOTE: Agar aapka API endpoint waqai aisa hai: /season/SeasonName/Username 
       To niche wali line use karein:
       const response = await axios.post(`${ip}season/${newSeasonName}/${storedUsername}`);
    */

      if (response.status === 200 || response.status === 201) {
        Alert.alert('Success', 'Season added successfully!');
        setNewSeasonName('');
        setModalVisible(false);
        fetchSeasons();
      }
    } catch (error) {
      console.error('Add Season Error:', error);

      // 404 Error details check karne ke liye
      if (error.response?.status === 404) {
        Alert.alert(
          'Error 404',
          'Endpoint not found. Please check your API URL in config.',
        );
      } else {
        const errorMsg =
          error.response?.data?.message || 'Failed to add season';
        Alert.alert('Error', errorMsg);
      }
    } finally {
      setAdding(false);
    }
  };
  const renderSeasonCard = ({ item }) => (
    <View style={styles.seasonCard}>
      <Text style={styles.seasonTitle}>{item.name}</Text>
      <View style={styles.divider} />
      <TouchableOpacity
        style={styles.detailsBtn}
        onPress={() =>
          navigation.navigate('ViewTournaments', {
            seasonId: item.id,
            seasonName: item.name,
          })
        }
      >
        <Text style={styles.detailsBtnText}>View Tournaments</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>All Seasons</Text>
        <View style={styles.accentLine} />
      </View>

      {/* Main List */}
      {loading ? (
        <ActivityIndicator color="#38BDF8" size="large" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={seasons}
          renderItem={renderSeasonCard}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={fetchSeasons}
              tintColor="#38BDF8"
            />
          }
          ListEmptyComponent={
            <Text style={styles.noDataText}>No Seasons found.</Text>
          }
        />
      )}

      {/* 🔹 ADD SEASON MODAL (TextBox Screen) */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Season</Text>

            <TextInput
              style={styles.input}
              placeholder="Season Name (e.g. 2024-25)"
              placeholderTextColor="#64748B"
              value={newSeasonName}
              onChangeText={setNewSeasonName}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#334155' }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#38BDF8' }]}
                onPress={handleAddSeason}
                disabled={adding}
              >
                {adding ? (
                  <ActivityIndicator color="#0F172A" />
                ) : (
                  <Text style={[styles.btnText, { color: '#0F172A' }]}>
                    Add Season
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Floating Button (Role Check) */}
      {userRole === 'ADMIN' && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  header: { paddingVertical: 20, alignItems: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  accentLine: {
    height: 3,
    width: 40,
    backgroundColor: '#38BDF8',
    marginTop: 5,
    borderRadius: 2,
  },
  listContent: { padding: 15, paddingBottom: 100 },
  seasonCard: {
    backgroundColor: '#1E293B',
    borderRadius: 15,
    padding: 16,
    marginBottom: 15,
    elevation: 5,
  },
  seasonTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 12 },
  detailsBtn: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  detailsBtnText: { color: '#38BDF8', fontWeight: 'bold', fontSize: 14 },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#38BDF8',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  fabIcon: { color: '#0F172A', fontSize: 30, fontWeight: 'bold' },
  noDataText: { color: '#64748B', textAlign: 'center', marginTop: 50 },

  // 🔹 Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1E293B',
    width: '85%',
    borderRadius: 20,
    padding: 25,
    elevation: 10,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  modalBtn: {
    flex: 0.45,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
});
