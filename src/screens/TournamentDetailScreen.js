import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getTournamentsBySeason } from '../api/seasonApi';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

const TournamentDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { seasonID, seasonName, sportID } = route.params || {};

  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("account").then(res => {
      if (res) {
        const account = JSON.parse(res);
        setIsAdmin(account?.role?.toUpperCase() === "ADMIN");
      }
    });
  }, []);

  const fetchTournaments = async () => {
    if (!seasonID) return;
    try {
      setLoading(true);
      // Depending on if sportID is present, we might want to filter or use different API
      // For now sticking to getTournamentsBySeason as per web
      const data = await getTournamentsBySeason(seasonID);
      setTournaments(data || []);
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTournaments();
    }, [seasonID]),
  );

  const handleTournamentPress = item => {
    // Navigate to SportTournamentDetail as this lists sports in a season
    navigation.navigate('SportTournamentDetail', {
      sportID: item.sportId,
      seasonID: seasonID,
      seasonName: item.name,
    });
  };

  const handleAddTournament = () => {
    // Navigate to SportSelection to add a sport to the season
    navigation.navigate('SportSelection', {
      seasonID,
      seasonName,
    });
  };

  if (loading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {seasonName || 'Season Tournaments'}
        </Text>
      </View>

      <View style={styles.content}>
        <FlatList
          data={tournaments}
          keyExtractor={item => item.sportId?.toString() || item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => handleTournamentPress(item)}
            >
              <View style={styles.cardContent}>
                <Text style={styles.tournamentName}>{item.name}</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{item.tournamentCount}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                No tournaments found in this season.
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 80 }}
        />

        {isAdmin && (
          <TouchableOpacity style={styles.fab} onPress={handleAddTournament}>
            <Icon name="add" size={30} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    backgroundColor: '#dc2626',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tournamentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 16,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#dc2626',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  countBadge: {
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countText: {
    color: '#dc2626',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default TournamentDetailScreen;
