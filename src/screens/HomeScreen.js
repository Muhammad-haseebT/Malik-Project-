import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Navbar from '../components/Navbar';
import SportFilter from '../components/SportFilter';
import MatchCard from '../components/MatchCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { getMatchBySportAndStatus } from '../api/matchApi';
import { getData } from '../utils/storage';

const HomeScreen = () => {
  const [live, setLive] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [username, setUsername] = useState('');
  const [searchLive, setSearchLive] = useState([]);
  const [searchUpcoming, setSearchUpcoming] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState('All');

  const navigation = useNavigation();

  const fetchMatches = async (sport = 'All') => {
    setLoading(true);
    try {
      const [liveRes, upcomingRes] = await Promise.all([
        getMatchBySportAndStatus(sport, 'LIVE'),
        getMatchBySportAndStatus(sport, 'UPCOMING'),
      ]);

      setLive(liveRes.data);
      setSearchLive(liveRes.data);
      setUpcoming(upcomingRes.data);
      setSearchUpcoming(upcomingRes.data);

      const account = await getData('account');
      if (account) {
        setUsername(account.name || 'User');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMatches(selectedSport).then(() => setRefreshing(false));
  }, [selectedSport]);

  const handleSportFilter = sport => {
    setSelectedSport(sport);
    fetchMatches(sport);
  };

  const onSearch = text => {
    const search = text.toLowerCase();
    if (!search || search.trim() === '') {
      setSearchLive(live);
      setSearchUpcoming(upcoming);
      return;
    }

    setSearchLive(
      live.filter(
        m =>
          m.team1Name?.toLowerCase().includes(search) ||
          m.team2Name?.toLowerCase().includes(search) ||
          m.tournamentName?.toLowerCase().includes(search),
      ),
    );
    setSearchUpcoming(
      upcoming.filter(
        m =>
          m.team1Name?.toLowerCase().includes(search) ||
          m.team2Name?.toLowerCase().includes(search) ||
          m.tournamentName?.toLowerCase().includes(search),
      ),
    );
  };

  const handleClick = match => {
    // Logic from Home.jsx regarding decision/toss can be complex.
    // For now, passing the whole match object to MatchDetails
    // navigation.navigate('MatchDetails', { matchId: match.id, ...match });
    navigation.navigate('MatchDetails', { match });
  };

  return (
    <View style={styles.container}>
      <Navbar username={username} onSearch={onSearch} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <SportFilter
          onFilter={handleSportFilter}
          selectedSport={selectedSport}
        />

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            <Text style={styles.sectionTitle}>Live Matches</Text>
            {searchLive.length === 0 ? (
              <Text style={styles.noData}>No Live Matches</Text>
            ) : (
              searchLive.map(match => (
                <MatchCard
                  key={match.id}
                  title={match.tournamentName}
                  team1={match.team1Name}
                  team2={match.team2Name}
                  extra={match.status}
                  onClick={() => handleClick(match)}
                />
              ))
            )}

            <Text style={styles.sectionTitle}>Upcoming Matches</Text>
            {searchUpcoming.length === 0 ? (
              <Text style={styles.noData}>No Upcoming Matches</Text>
            ) : (
              searchUpcoming.map(match => (
                <MatchCard
                  key={match.id}
                  title={match.tournamentName}
                  team1={match.team1Name}
                  team2={match.team2Name}
                  extra={`${match.date} ${match.time}`}
                  onClick={() => handleClick(match)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1f2937',
    marginTop: 10,
  },
  noData: {
    color: '#6b7280',
    fontStyle: 'italic',
    marginBottom: 20,
  },
});

export default HomeScreen;
