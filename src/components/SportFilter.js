import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';

const SportFilter = ({ onFilter, selectedSport }) => {
  const sports = [
    { name: 'All', value: 'All' },
    { name: 'Cricket', value: 'Cricket' },
    { name: 'Futsal', value: 'Futsal' },
    { name: 'VolleyBall', value: 'VolleyBall' },
    { name: 'TableTennis', value: 'TableTennis' },
    { name: 'Badminton', value: 'Badminton' },
    { name: 'TugOfWar', value: 'TugOfWar' },
    { name: 'Ludo', value: 'Ludo' },
    { name: 'Chess', value: 'Chess' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sports.map(sport => (
          <TouchableOpacity
            key={sport.value}
            onPress={() => onFilter(sport.value)}
            style={[
              styles.button,
              selectedSport === sport.value
                ? styles.selectedButton
                : styles.unselectedButton,
            ]}
          >
            <Text
              style={[
                styles.text,
                selectedSport === sport.value
                  ? styles.selectedText
                  : styles.unselectedText,
              ]}
            >
              {sport.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: 5,
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedButton: {
    backgroundColor: '#991b1b', // red-800
    borderColor: '#fca5a5', // red-300
  },
  unselectedButton: {
    backgroundColor: '#dc2626', // red-600
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectedText: {
    color: 'white',
  },
  unselectedText: {
    color: 'white',
  },
});

export default SportFilter;
