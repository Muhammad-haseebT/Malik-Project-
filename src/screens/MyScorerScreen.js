import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getMatchScorer } from '../api/matchApi';
import { getData } from '../utils/storage';
import MatchCard from '../components/common/MatchCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const MyScorerScreen = () => {
  const navigation = useNavigation();
  const [scorer, setScorer] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchScorer = async () => {
      setLoading(true);
      try {
        const account = await getData('account');
        if (account) {
          const response = await getMatchScorer(account.id);
          setScorer(response.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchScorer();
  }, []);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>My Scorer</Text>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {scorer.length === 0 ? (
            <Text style={styles.noData}>No assigned matches found</Text>
          ) : (
            scorer.map(match => (
              <MatchCard
                key={match.id}
                title={match.tournamentName}
                team1={match.team1Name}
                team2={match.team2Name}
                extra={match.status}
                onClick={() => navigation.navigate('MatchDetails', { match })}
              />
            ))
          )}
        </ScrollView>
      )}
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
    color: '#dc2626',
    textAlign: 'center',
    marginVertical: 20,
  },
  scrollContent: {
    paddingTop: 10,
  },
  noData: {
    textAlign: 'center',
    marginTop: 20,
    color: '#6b7280',
    fontSize: 16,
  },
});

export default MyScorerScreen;
