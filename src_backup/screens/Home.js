// File: screens/Home.js
import React, { use, useState, useEffect } from 'react';
import axios from 'axios';
import { ip } from '../../config';
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  refreshing,
  onRefresh,
} from 'react-native';
import HomeHeader from '../components/HOMEHEADER';
import { get } from 'react-native/Libraries/NativeComponent/NativeComponentRegistry';

export default function Home() {
  const [selectedSport, setSelectedSport] = useState('All');
  const [liveMatches, setLiveMatches] = useState([]);
  const [upcomingMatches, setUpcomingMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const sportsList = [
    'All',
    'Cricket',
    'Futsal',
    'VolleyBall',
    'TableTennis',
    'Badminton',
    'TugOfWar',
    'Ludo',
    'Chess',
  ];

  const fetchData = async sport => {
    setLoading(true);
    try {
      const sportParam = sport === 'All' ? '' : sport;

      // Dono API calls saath mein karein
      const [liveRes, upcomingRes] = await Promise.all([
        axios.get(`${ip}match/sport`, {
          params: { status: 'LIVE', name: sportParam },
        }),
        axios.get(`${ip}match/sport`, {
          params: { status: 'UPCOMING', name: sportParam },
        }),
      ]);

      setLiveMatches(liveRes.data);
      setUpcomingMatches(upcomingRes.data);
    } catch (error) {
      console.error('Fetch Error:', error);
    } finally {
      setLoading(false);
    }
  };
  // 3. Click handle karne ka function

  useEffect(() => {
    fetchData('All');
  }, []);
  const renderLiveCard = ({ item }) => (
    <View style={styles.liveCard}>
      <Text style={styles.liveBadge}>LIVE</Text>
      <Text style={styles.matchTitle}>{item.tournamentName}</Text>
      <View style={styles.row}>
        <Text style={styles.team}>{item.team1Name}</Text>
        <Text style={styles.vs}>VS</Text>
        <Text style={styles.team}>{item.team2Name}</Text>
      </View>
      <Text style={styles.time}>
        {item.venue} • {item.time}
      </Text>
    </View>
  );

  const renderUpcomingCard = ({ item }) => (
    <View style={styles.upcomingCard}>
      <Text style={styles.matchTitle}>{item.tournamentName}</Text>
      <Text style={styles.matchTeams}>
        {item.team1Name} vs {item.team2Name}
      </Text>
      <Text style={styles.matchInfo}>
        {item.date} | {item.time} | {item.venue}
      </Text>
    </View>
  );
  // Header content jo FlatList ke upar dikhega
  const ListHeader = () => (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabContainer}
      >
        {sportsList.map((item, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => {
              setSelectedSport(item);
              fetchData(item);
            }}
            style={[styles.tab, selectedSport === item && styles.activeTab]}
          >
            <Text style={styles.tabText}>{item}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>Live Matches</Text>
      {liveMatches.length === 0 && (
        <Text style={styles.noData}>No Live Matches</Text>
      )}

      {/* Hum Live Matches ko nested map ya Horizontal FlatList bana sakte hain */}
      {liveMatches.map(item => (
        <View key={item.id}>{renderLiveCard({ item })}</View>
      ))}

      <Text style={styles.sectionTitle}>Upcoming Matches</Text>
      {upcomingMatches.length === 0 && (
        <Text style={styles.noData}>No Upcoming Matches</Text>
      )}
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Header */}
      <HomeHeader />

      {loading ? (
        <ActivityIndicator
          color="#38BDF8"
          size="large"
          style={{ marginTop: 50 }}
        />
      ) : (
        <FlatList
          data={upcomingMatches}
          keyExtractor={item => item.id.toString()}
          renderItem={renderUpcomingCard}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#38BDF8"
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  content: { padding: 10 },
  tab: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
  },
  tabText: { color: '#fff', fontSize: 14 },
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
  team: { color: '#CBD5E1', fontSize: 14 },
  score: { color: '#fff', fontWeight: 'bold' },
  time: { color: '#94A3B8', fontSize: 12, marginTop: 8 },
  upcomingCard: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
  },
  vs: { color: '#fff', fontWeight: 'bold' },
  matchTitle: { color: '#38BDF8', fontWeight: 'bold', fontSize: 15 },
  matchTeams: { color: '#fff', marginVertical: 4 },
  matchInfo: { color: '#94A3B8', fontSize: 12 },
});
