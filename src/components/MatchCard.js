import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const MatchCard = ({ title, team1, team2, extra, onClick }) => {
  return (
    <TouchableOpacity onPress={onClick} style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.matchInfo}>
        <Text style={styles.team}>{team1}</Text>
        <Text style={styles.vs}>vs</Text>
        <Text style={styles.team}>{team2}</Text>
      </View>
      <Text style={styles.extra}>{extra}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#f87171', // red-400
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#dc2626', // red-600
    marginBottom: 8,
  },
  matchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  team: {
    fontSize: 16,
    color: '#374151', // gray-700
  },
  vs: {
    fontWeight: 'bold',
    marginHorizontal: 5,
    color: '#374151',
  },
  extra: {
    fontSize: 12,
    color: '#6b7280', // gray-500
    marginTop: 4,
  },
});

export default MatchCard;
