import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getMatchBySportAndStatus } from '../api/matchApi';
import SportFilter from '../components/SportFilter';
import StatusFilter from '../components/StatusFilter';
import MatchCard from '../components/MatchCard';
import LoadingSpinner from '../components/LoadingSpinner';

const MatchesScreen = () => {
  const navigation = useNavigation();
  const [matches, setMatches] = useState([]);
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchMatches = async () => {
      setLoading(true);
      try {
        let response;

        response = await getMatchBySportAndStatus(
          selectedSport,
          selectedStatus,
        );

        setMatches(response.data || []);
      } catch (err) {
        console.error(err);
        setMatches([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();
  }, [selectedSport, selectedStatus]);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>Matches</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <SportFilter
          onFilter={setSelectedSport}
          selectedSport={selectedSport}
        />
        <StatusFilter
          onFilter={setSelectedStatus}
          selectedStatus={selectedStatus}
        />

        {loading ? (
          <LoadingSpinner />
        ) : (
          <View>
            {matches.length === 0 ? (
              <Text style={styles.noData}>No matches found</Text>
            ) : (
              matches.map(match => (
                <MatchCard
                  key={match.id}
                  title={match.tournamentName}
                  team1={match.team1Name}
                  team2={match.team2Name}
                  extra={
                    match.status === 'LIVE'
                      ? 'LIVE'
                      : `${match.date} ${match.time}`
                  }
                  onClick={() => navigation.navigate('MatchDetails', { match })}
                />
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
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
    color: '#dc2626', // red-600
    textAlign: 'center',
    marginBottom: 20,
  },
  scrollContent: {
    paddingTop: 50, // Space for header/back button
  },
  noData: {
    textAlign: 'center',
    marginTop: 20,
    color: '#6b7280',
    fontSize: 16,
  },
});

export default MatchesScreen;
