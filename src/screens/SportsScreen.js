import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';

// Assets
const sportsData = [
  { name: 'Cricket', img: require('../assets/Cricket.png') },
  { name: 'Futsal', img: require('../assets/Futsal.png') },
  { name: 'Volleyball', img: require('../assets/VolleyBall.png') },
  { name: 'Table Tennis', img: require('../assets/TableTennis.png') },
  { name: 'Badminton', img: require('../assets/Badminton.png') },
  { name: 'Ludo', img: require('../assets/Ludo.png') },
  {
    name: 'Tug Of War',
    img: require('../assets/Tug Of War.png'),
    fullWidth: true,
  },
  { name: 'Chess', img: require('../assets/Chess.png'), fullWidth: true },
];

const SportsScreen = () => {
  const navigation = useNavigation();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>Sports</Text>

      <View style={styles.grid}>
        {sportsData.map((sport, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.card, sport.fullWidth && styles.fullWidthCard]}
            onPress={() => console.log(`Clicked ${sport.name}`)}
          >
            <Image
              source={sport.img}
              style={[
                styles.image,
                sport.fullWidth ? styles.fullWidthImage : styles.normalImage,
              ]}
              resizeMode="contain"
            />
            <Text style={styles.sportName}>{sport.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
    paddingBottom: 40,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
  },
  fullWidthCard: {
    width: '100%',
  },
  image: {
    marginBottom: 8,
  },
  normalImage: {
    height: 80,
    width: '100%',
  },
  fullWidthImage: {
    height: 120,
    width: '100%',
  },
  sportName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
});

export default SportsScreen;
