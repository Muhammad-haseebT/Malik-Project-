import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';

const sports = [
  { name: "All", value: "All" },
  { name: "Cricket", value: "Cricket" },
  { name: "Futsal", value: "Futsal" },
  { name: "VolleyBall", value: "VolleyBall" },
  { name: "Table Tennis", value: "Table Tennis" },
  { name: "Badminton", value: "Badminton" },
  { name: "Tug Of War", value: "Tug Of War" },
  { name: "Ludo", value: "Ludo" },
  { name: "Chess", value: "Chess" },
];

export default function SportFilter({ onFilter, selectedSport }) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sports.map((sport) => {
          const isSelected = selectedSport === sport.value;
          return (
            <TouchableOpacity
              key={sport.value}
              onPress={() => onFilter(sport.value)}
              style={[
                styles.button,
                isSelected ? styles.buttonSelected : styles.buttonUnselected
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.buttonText,
                  isSelected ? styles.textSelected : styles.textUnselected
                ]}
              >
                {sport.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    marginBottom: 24,
  },
  scrollContent: {
    paddingHorizontal: 8,
  },
  button: {
    minWidth: 80,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  buttonSelected: {
    backgroundColor: '#991b1b', // red-800
    borderWidth: 2,
    borderColor: '#fca5a5', // ring-red-300
  },
  buttonUnselected: {
    backgroundColor: '#dc2626', // red-600
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  textSelected: {
    color: '#ffffff',
  },
  textUnselected: {
    color: '#ffffff',
  },
});
