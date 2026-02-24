import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import axios from 'axios';
import { ip } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ViewTournaments({ route, navigation }) {
  const { seasonId, seasonName } = route.params;

  const [sportsData, setSportsData] = useState([]);
  const [tournamentList, setTournamentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [selectedSportId, setSelectedSportId] = useState(null);
  const [showSportsList, setShowSportsList] = useState(true);
  const [userRole, setUserRole] = useState('');

  // 🔹 Modals aur Input ke liye States
  const [modalVisible, setModalVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const response = await axios.get(`${ip}season/${seasonId}`);
        setSportsData(response.data);
        const role = await AsyncStorage.getItem('role');
        if (role) setUserRole(role);
      } catch (error) {
        console.error('Initial Fetch Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, [seasonId]);

  const handleSportClick = async sportId => {
    setSelectedSportId(sportId);
    setShowSportsList(false);
    setListLoading(true);
    try {
      const response = await axios.get(
        `${ip}season/tournaments/${seasonId}/${sportId}`,
      );
      setTournamentList(response.data);
    } catch (error) {
      console.error('Tournament List Error:', error);
      setTournamentList([]);
    } finally {
      setListLoading(false);
    }
  };

  // 🔹 Common Add Handler (Bifurcated Logic)
  const handleAddItem = async () => {
    if (!inputValue.trim()) {
      Alert.alert('Error', 'Field cannot be empty');
      return;
    }

    setIsSubmitting(true);
    try {
      const storedUsername = await AsyncStorage.getItem('user_name');

      if (showSportsList) {
        // --- LOGIC FOR ADDING SPORT ---
        console.log('Adding Sport:', inputValue);
        // API Call Example:
        // await axios.post(`${ip}addSport/${inputValue}/${storedUsername}`);
        Alert.alert('Success', 'Sport added successfully (Logic here)');
      } else {
        // --- LOGIC FOR ADDING TOURNAMENT ---
        console.log('Adding Tournament to Sport ID:', selectedSportId);
        // API Call Example:
        const response = await axios.post(
          `${ip}tournament/${inputValue}/${seasonId}/${selectedSportId}/${storedUsername}`,
        );

        if (response.status === 200 || response.status === 201) {
          Alert.alert('Success', 'Tournament added!');
          handleSportClick(selectedSportId); // List refresh karein
        }
      }

      setInputValue('');
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />
      <View style={styles.mainWrapper}>
        {/* Banner & Title */}
        <View style={styles.imageContainer}>
          <Image
            source={require('../../assets/image.png')}
            style={styles.bannerImage}
            resizeMode="cover"
          />
        </View>
        <View style={styles.titleSection}>
          <Text style={styles.seasonTitle}>{seasonName}</Text>
          <View style={styles.accentLine} />
        </View>

        {loading ? (
          <ActivityIndicator
            color="#38BDF8"
            size="large"
            style={{ marginTop: 20 }}
          />
        ) : (
          <View style={{ flex: 1 }}>
            {showSportsList ? (
              /* 1️⃣ SPORTS LIST */
              <FlatList
                data={sportsData}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.sportCard}
                    onPress={() => handleSportClick(item.sportId)}
                  >
                    <Text style={styles.sportNameText}>{item.name}</Text>
                    <Text style={styles.countText}>{item.tournamentCount}</Text>
                  </TouchableOpacity>
                )}
                keyExtractor={item => item.sportId.toString()}
                contentContainerStyle={styles.listContainer}
              />
            ) : (
              /* 2️⃣ TOURNAMENT LIST */
              <>
                <TouchableOpacity
                  onPress={() => setShowSportsList(true)}
                  style={styles.backBtn}
                >
                  <Text style={{ color: '#38BDF8' }}>← Back to Sports</Text>
                </TouchableOpacity>

                {listLoading ? (
                  <ActivityIndicator
                    color="#38BDF8"
                    style={{ marginTop: 20 }}
                  />
                ) : (
                  <FlatList
                    data={tournamentList}
                    renderItem={({ item }) => (
                      <View style={styles.tournamentItem}>
                        <Text style={styles.tName}>{item.name}</Text>
                      </View>
                    )}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={styles.tListContainer}
                    ListEmptyComponent={
                      <Text style={styles.emptyText}>No data found.</Text>
                    }
                  />
                )}
              </>
            )}
          </View>
        )}
      </View>
      {/* 🔹 DYNAMIC MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {showSportsList ? 'Add New Sport' : 'Add New Tournament'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={
                showSportsList ? 'Enter Sport Name' : 'Enter Tournament Name'
              }
              placeholderTextColor="#64748B"
              value={inputValue}
              onChangeText={setInputValue}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.mBtn, { backgroundColor: '#334155' }]}
              >
                <Text style={{ color: 'white' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddItem}
                style={[styles.mBtn, { backgroundColor: '#38BDF8' }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#0F172A" />
                ) : (
                  <Text style={{ color: '#0F172A', fontWeight: 'bold' }}>
                    Add
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* 🔹 PLUS BUTTON (Modified Logic) */}
      {userRole === 'ADMIN' && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            if (showSportsList) {
              // AGAR PEHLI LIST (SPORTS) HAI TO SCREEN PAR BHEJO
              navigation.navigate('SportSelection', {
                sid: seasonId,
                sname: seasonName,
              });
            } else {
              // AGAR DUSRI LIST (TOURNAMENTS) HAI TO MODAL KHOLO
              navigation.navigate('CreateTournament', {
                sid: seasonId,
               sportId: selectedSportId,
              });
            }
          }}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      )}{' '}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  mainWrapper: { flex: 1, marginTop: 10 },
  imageContainer: { paddingHorizontal: 15 },
  bannerImage: { width: '100%', height: 140, borderRadius: 15 },
  titleSection: { paddingHorizontal: 20, paddingVertical: 10 },
  seasonTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  accentLine: {
    height: 3,
    width: 45,
    backgroundColor: '#38BDF8',
    marginTop: 4,
  },
  listContainer: { paddingHorizontal: 15 },
  sportCard: {
    backgroundColor: '#1E293B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#E11D48',
  },
  sportNameText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  countText: { color: '#38BDF8', fontSize: 16, fontWeight: 'bold' },
  backBtn: { paddingHorizontal: 20, marginBottom: 10 },
  tListContainer: { paddingHorizontal: 15, paddingBottom: 100 },
  tournamentItem: {
    backgroundColor: '#1E293B',
    padding: 15,
    borderRadius: 12,
    marginBottom: 8,
  },
  tName: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  fab: {
    position: 'absolute',
    bottom: 25,
    right: 20,
    backgroundColor: '#38BDF8',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  fabIcon: { color: '#0F172A', fontSize: 30, fontWeight: 'bold' },
  emptyText: { color: '#475569', textAlign: 'center', marginTop: 20 },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1E293B',
    width: '85%',
    padding: 20,
    borderRadius: 15,
  },
  modalTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    backgroundColor: '#0F172A',
    color: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  mBtn: { padding: 12, borderRadius: 8, width: '48%', alignItems: 'center' },
});
