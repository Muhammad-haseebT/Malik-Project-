import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import { ip } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SportSelection({ navigation, route }) {
  // 1. Android ki tarah SeasonId lena (intent.getLongExtra ki jagah)
  const { sid, sname } = route.params;

  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [selectedSports, setSelectedSports] = useState([]);

  // Android companion object ki tarah IDs aur Names
  const sportsData = [
    { id: 1, name: 'Cricket', icon: require('../../assets/cricket.jpeg') },
    { id: 2, name: 'Futsal', icon: require('../../assets/futsal.jpeg') },
    { id: 3, name: 'Volleyball', icon: require('../../assets/vb.jpeg') },
    { id: 4, name: 'Table Tennis', icon: require('../../assets/tt.jpeg') },
    { id: 5, name: 'Badminton', icon: require('../../assets/bdm10.jpeg') },
    { id: 6, name: 'Ludo', icon: require('../../assets/luddo.png') },
    { id: 7, name: 'Tug of War', icon: require('../../assets/tow.jpeg') },
    { id: 8, name: 'Chess', icon: require('../../assets/chess.jpeg') },
  ];

  useEffect(() => {
    // Role check karna (SharedPreferences ki tarah)
    const getRole = async () => {
      const role = await AsyncStorage.getItem('role');
      setUserRole(role || '');
    };
    getRole();
  }, []);

  const toggleSport = id => {
    if (selectedSports.includes(id)) {
      setSelectedSports(selectedSports.filter(item => item !== id));
    } else {
      setSelectedSports([...selectedSports, id]);
    }
  };

  // 🔹 MAIN ACTION: addSportsToSeason (Retrofit logic)
  const handleAddSelected = async () => {
    if (selectedSports.length === 0) {
      Alert.alert('Selection Empty', 'Please select at least one sport');
      return;
    }

    // disableButton() logic start
    setLoading(true);

    try {
      // Android ka SeasonSportsRequest DTO create karna
      const requestPayload = {
        seasonId: parseInt(sid),
        sportsIds: selectedSports, // IDs ki list
      };

      // api.addSportsToSeason(request).enqueue(...)
      const response = await axios.post(`${ip}add-sports`, requestPayload);

      if (response.status === 200 || response.status === 201) {
        Alert.alert('Success', 'Sports added successfully!');
        // openNextScreen logic
        navigation.goBack();
      } else {
        Alert.alert('Error', 'Server error occurred');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error.message || 'Network failure');
    } finally {
      // enableButton() logic
      setLoading(false);
    }
  };

  const renderSportBox = ({ item }) => {
    const isSelected = selectedSports.includes(item.id);
    return (
      <TouchableOpacity
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => toggleSport(item.id)}
        activeOpacity={0.8}
      >
        <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
          {isSelected && <Text style={styles.checkTick}>✓</Text>}
        </View>
        <View style={styles.iconContainer}>
          <Image source={item.icon} style={styles.image} resizeMode="contain" />
        </View>
        <View
          style={[
            styles.nameContainer,
            isSelected && styles.selectedNameContainer,
          ]}
        >
          <Text
            style={[styles.sportName, isSelected && styles.selectedSportText]}
          >
            {item.name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />

      {/* Back Button and Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Text style={{ color: '#38BDF8', fontSize: 18 }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Sports</Text>
      </View>

      <FlatList
        data={sportsData}
        renderItem={renderSportBox}
        keyExtractor={item => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
      />

      {/* Role based visibility for Add Button */}
      {userRole.toUpperCase() === 'ADMIN' && (
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.addButton, loading && { opacity: 0.7 }]}
            onPress={handleAddSelected}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0F172A" />
            ) : (
              <Text style={styles.addButtonText}>
                ADD SELECTED ({selectedSports.length})
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Progress Overlay (Android setLoading ki tarah) */}
      {loading && (
        <View style={styles.progressOverlay}>
          <ActivityIndicator size="large" color="#38BDF8" />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  backBtn: { marginRight: 20 },
  headerTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  listContent: { padding: 15, paddingBottom: 100 },
  columnWrapper: { justifyContent: 'space-between' },
  card: {
    backgroundColor: '#1E293B',
    width: '47%',
    aspectRatio: 0.9,
    borderRadius: 20,
    marginBottom: 18,
    alignItems: 'center',
    padding: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: { borderColor: '#38BDF8' },
  checkbox: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#38BDF8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: '#38BDF8' },
  checkTick: { color: '#0F172A', fontWeight: 'bold' },
  iconContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '80%', height: '80%' },
  nameContainer: {
    backgroundColor: '#334155',
    width: '100%',
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 10,
    alignItems: 'center',
  },
  selectedNameContainer: { backgroundColor: '#38BDF8' },
  sportName: { fontSize: 13, fontWeight: 'bold', color: '#38BDF8' },
  selectedSportText: { color: '#0F172A' },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: 20,
    backgroundColor: '#0F172A',
  },
  addButton: {
    backgroundColor: '#38BDF8',
    height: 55,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: { color: '#0F172A', fontSize: 16, fontWeight: 'bold' },
  progressOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
