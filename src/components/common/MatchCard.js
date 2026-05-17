import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const sports = [
  "Cricket",
  "Futsal",
  "Volleyball",
  "Table Tennis",
  "Badminton",
  "Ludo",
  "Tug Of War",
  "Chess",
];

const MatchCard = ({
  title,
  team1,
  team2,
  extra,
  team1Id,
  team2Id,
  sportId,
  onClick,
}) => {
  return (
    <TouchableOpacity
      style={styles.cardContainer}
      onPress={onClick}
      activeOpacity={0.8}
    >
      {/* Sport Name - Top Left */}
      <View style={styles.badgeContainer}>
        <Text style={styles.badgeText}>
          {sports[sportId - 1]?.toUpperCase() || 'UNKNOWN'}
        </Text>
      </View>

      {/* Main Content */}
      <Text style={styles.titleText}>{title}</Text>

      <Text style={styles.teamsText}>
        {team1} <Text style={styles.vsText}>vs</Text> {team2}
      </Text>

      <View style={styles.extraContainer}>
        <Text style={styles.extraText}>{extra}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    position: 'relative',
    borderWidth: 2,
    borderColor: '#f87171', // red-400
    borderRadius: 8,
    padding: 16,
    paddingTop: 28,
    margin: 16,
    marginTop: 24,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#f87171', // red-400
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 6, // Match the card's border radius
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  titleText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#dc2626', // red-600
  },
  teamsText: {
    color: '#374151', // gray-700
    marginTop: 8,
    fontSize: 16,
  },
  vsText: {
    fontWeight: 'bold',
    color: '#f87171', // red-400
    marginHorizontal: 4,
  },
  extraContainer: {
    marginTop: 8,
  },
  extraText: {
    color: '#6b7280', // gray-500
    fontWeight: '500',
    fontSize: 12,
  },
});

export default MatchCard;
