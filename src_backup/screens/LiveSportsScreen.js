import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

const LiveSportsScreen = () => {
  return (
    <ScrollView style={styles.container}>
      {/* Top Sports Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {[
          'All Sports',
          'Cricket',
          'Football',
          'VolleyBall',
          'Live Matches',
        ].map((item, index) => (
          <TouchableOpacity key={index} style={styles.tab}>
            <Text style={styles.tabText}>{item}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Live Matches */}
      <Text style={styles.sectionTitle}>Live Match</Text>

      {/* Live Match Card 1 */}
      <View style={styles.liveCard}>
        <Text style={styles.liveBadge}>LIVE</Text>

        <View style={styles.row}>
          <Text style={styles.team}>Team Shaheen</Text>
          <Text style={styles.score}>78 - 4.5</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.team}>Team Shah</Text>
          <Text style={styles.score}>78 - 65</Text>
        </View>

        <Text style={styles.time}>4th Quarter - 30 Remaining</Text>
      </View>

      {/* Live Match Card 2 */}
      <View style={styles.liveCard}>
        <Text style={styles.liveBadge}>LIVE</Text>

        <View style={styles.row}>
          <Text style={styles.team}>Team Falcons</Text>
          <Text style={styles.score}>--</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.team}>Team Asad</Text>
          <Text style={styles.score}>--</Text>
        </View>

        <Text style={styles.time}>4th Quarter - 05:30 Remaining</Text>
      </View>

      {/* Upcoming Matches */}
      <Text style={styles.sectionTitle}>Upcoming Matches</Text>

      <View style={styles.upcomingCard}>
        <Text style={styles.matchTitle}>LSX Summer Cup - Final</Text>
        <Text style={styles.matchTeams}>Team Shah vs Team Asad</Text>
        <Text style={styles.matchInfo}>
          2/12/2025 / 10:00 PM / DPS Rawalpindi
        </Text>
      </View>

      <View style={styles.upcomingCard}>
        <Text style={styles.matchTitle}>LSX Regional League - Match 5</Text>
        <Text style={styles.matchTeams}>Team Shah vs Team Ali</Text>
        <Text style={styles.matchInfo}>
          3/12/2025 / 07:00 PM / DPS Rawalpindi
        </Text>
      </View>
    </ScrollView>
  );
};

export default LiveSportsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 10,
  },

  tab: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
  },

  tabText: {
    color: '#fff',
    fontSize: 14,
  },

  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 15,
  },

  liveCard: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
  },

  liveBadge: {
    color: '#fff',
    backgroundColor: 'red',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    borderRadius: 5,
    fontSize: 12,
    marginBottom: 10,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },

  team: {
    color: '#CBD5E1',
    fontSize: 14,
  },

  score: {
    color: '#fff',
    fontWeight: 'bold',
  },

  time: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 8,
  },

  upcomingCard: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
  },

  matchTitle: {
    color: '#38BDF8',
    fontWeight: 'bold',
    fontSize: 15,
  },

  matchTeams: {
    color: '#fff',
    marginVertical: 4,
  },

  matchInfo: {
    color: '#94A3B8',
    fontSize: 12,
  },
});
