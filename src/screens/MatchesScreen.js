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
import SportFilter from '../components/common/SportFilter';
import StatusFilter from '../components/common/StatusFilter';
import MatchCard from '../components/common/MatchCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const MatchesScreen = () => {
  const navigation = useNavigation();
  const [matches, setMatches] = useState([]);
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [loading, setLoading] = useState(false);
  const [sortOrder, setSortOrder] = useState('asc'); // "asc" | "desc"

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

  const sortedMatches = [...matches].sort((a, b) => {
    const aDate = new Date(`${a.date?.split('T')[0]}T${a.time || '00:00'}`);
    const bDate = new Date(`${b.date?.split('T')[0]}T${b.time || '00:00'}`);
    return sortOrder === 'asc' ? aDate - bDate : bDate - aDate;
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        <Text style={styles.header}>Matches</Text>

        <TouchableOpacity
          style={styles.sortButton}
          onPress={() =>
            setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'))
          }
          disabled={loading}
        >
          <Icon
            name={sortOrder === 'asc' ? 'arrow-down' : 'arrow-up'}
            size={14}
            color="#ef4444"
          />
          <Text style={styles.sortButtonText}>
            {sortOrder === 'asc' ? 'Oldest' : 'Newest'}
          </Text>
        </TouchableOpacity>
      </View>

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
              sortedMatches.map(match => (
                <MatchCard
                  key={match.id}
                  title={match.tournamentName}
                  team1={match.team1Name}
                  team2={match.team2Name}
                  extra={
                    match.status === 'LIVE'
                      ? 'LIVE'
                      : `${match.date?.split('T')[0]} ${match.time || ''}`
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
    zIndex: 10,
  },
  backButton: {
    backgroundColor: '#dc2626',
    borderRadius: 20,
    padding: 8,
    elevation: 5,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fecaca',
    elevation: 2,
  },
  sortButtonText: {
    color: '#ef4444',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 4,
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
