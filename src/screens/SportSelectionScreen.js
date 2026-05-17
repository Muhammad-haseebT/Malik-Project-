import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { add_Sports_To_Season } from '../api/seasonApi';
import LoadingSpinner from '../components/common/LoadingSpinner';

// Import Assets
import Cricket from '../assets/Cricket.png';
import Futsal from '../assets/Futsal.png';
import VolleyBall from '../assets/VolleyBall.png';
import TableTennis from '../assets/TableTennis.png';
import Badminton from '../assets/Badminton.png';
import Ludo from '../assets/Ludo.png';
import TugOfWar from '../assets/Tug Of War.png';
import Chess from '../assets/Chess.png';

const SportSelectionScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { seasonID, seasonName } = route.params || {};

  const [loading, setLoading] = useState(false);
  const [sports, setSports] = useState([
    { id: 1, name: 'Cricket', img: Cricket, selected: false },
    { id: 2, name: 'Futsal', img: Futsal, selected: false },
    { id: 3, name: 'Volleyball', img: VolleyBall, selected: false },
    { id: 4, name: 'Table Tennis', img: TableTennis, selected: false },
    { id: 5, name: 'Badminton', img: Badminton, selected: false },
    { id: 6, name: 'Ludo', img: Ludo, selected: false },
    { id: 7, name: 'Tug Of War', img: TugOfWar, selected: false },
    { id: 8, name: 'Chess', img: Chess, selected: false },
  ]);

  const selectedSports = sports.filter(sport => sport.selected);

  const toggleSport = id => {
    setSports(
      sports.map(sport =>
        sport.id === id ? { ...sport, selected: !sport.selected } : sport,
      ),
    );
  };

  const handleAdd = async () => {
    if (selectedSports.length === 0) return;

    setLoading(true);
    try {
      const sportsData = {
        sportsIds: selectedSports.map(sport => sport.id),
        seasonId: seasonID,
      };
      await add_Sports_To_Season(sportsData);
      Alert.alert('Success', 'Sports added successfully!', [
        {
          text: 'OK',
          onPress: () => {
            // Go back to TournamentDetail (Season Details) which should auto-refresh via useFocusEffect
            // Passing params just in case, though goBack is usually sufficient if previous screen updates
            navigation.navigate('TournamentDetail', {
              seasonID,
              seasonName,
            });
          },
        },
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to add sports to the season.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Sports</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {selectedSports.length > 0 && (
          <Text style={styles.countText}>
            {selectedSports.length} sport{selectedSports.length > 1 ? 's' : ''}{' '}
            selected
          </Text>
        )}

        <View style={styles.grid}>
          {sports.map(sport => (
            <TouchableOpacity
              key={sport.id}
              style={[
                styles.card,
                sport.selected ? styles.selectedCard : styles.unselectedCard,
              ]}
              onPress={() => toggleSport(sport.id)}
            >
              {sport.selected && (
                <View style={styles.checkMark}>
                  <Icon name="checkmark" size={16} color="white" />
                </View>
              )}
              <Image
                source={sport.img}
                style={styles.image}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.sportName,
                  sport.selected ? styles.selectedText : styles.unselectedText,
                ]}
              >
                {sport.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.addButton,
            selectedSports.length === 0 && styles.disabledButton,
          ]}
          onPress={handleAdd}
          disabled={selectedSports.length === 0 || loading}
        >
          {loading ? (
            <LoadingSpinner color="white" size="small" />
          ) : (
            <Text style={styles.addButtonText}>
              Add{' '}
              {selectedSports.length > 0 ? `(${selectedSports.length})` : ''}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    backgroundColor: '#dc2626',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  countText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    elevation: 2,
    height: 150,
  },
  unselectedCard: {
    borderColor: '#e5e7eb',
  },
  selectedCard: {
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  checkMark: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#dc2626',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '80%',
    height: '70%',
    marginBottom: 8,
  },
  sportName: {
    fontSize: 16,
    fontWeight: '600',
  },
  unselectedText: {
    color: '#374151',
  },
  selectedText: {
    color: '#dc2626',
  },
  addButton: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  disabledButton: {
    backgroundColor: '#d1d5db',
  },
  addButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default SportSelectionScreen;
