import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTournamentOverviewApi } from '../api/tournamentAPi';
import TournamentOverview from '../components/features/tournament/TournamentOverview';
import TournamentFixtures from '../components/features/tournament/TournamentFixtures';
import TournamentTeams from '../components/features/tournament/TournamentTeams';
import TournamentPoints from '../components/features/tournament/TournamentPoints';
import TournamentStatsTab from '../components/features/tournament/TournamentStatsTab';
import LoadingSpinner from '../components/common/LoadingSpinner';

const DetailedTournamentScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { tournamentId, tournamentName, sportId, doubleWicket } = route.params;
  const sportsList = [
    "cricket",
    "futsal",
    "volleyball",
    "tabletennis",
    "badminton",
    "ludo",
    "tugofwar",
    "chess",
  ];
  const sportName = sportsList[(sportId || overview?.sportId || 1) - 1];

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState({});
  const [isAdmin, setIsAdmin] = useState(false);

  // Fetch Overview Data
  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const response = await getTournamentOverviewApi(tournamentId);
        setOverview(response.data || {});
      } catch (error) {
        console.error('Error fetching overview:', error);
      } finally {
        setLoading(false);
      }
    };
    if (tournamentId) {
      fetchOverview();
    }
    AsyncStorage.getItem("account").then(res => {
      if (res) {
        const account = JSON.parse(res);
        setIsAdmin(account?.role?.toUpperCase() === "ADMIN");
      }
    });
  }, [tournamentId]);

  const handleEdit = () => {
    navigation.navigate('CreateTournament', {
      tournamentId,
      type: 'edit',
      seasonID: overview.seasonId,
      sportID: overview.sportId,
      doubleWicket: doubleWicket ?? overview.doubleWicket,
      tournamentData: overview,
    });
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'fixtures', label: 'Fixtures' },
    { id: 'teams', label: 'Teams' },
    { id: 'points', label: 'Points' },
    { id: 'stats', label: 'Stats' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.iconButton}
          >
            <Icon name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {tournamentName || 'Tournament'}
          </Text>
          {isAdmin && (
            <TouchableOpacity onPress={handleEdit} style={styles.iconButton}>
              <Icon name="pencil" size={24} color="white" />
            </TouchableOpacity>
          )}
        </View>

        {/* Scrollable Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.activeTab]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.id && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content Area */}
      <View style={styles.content}>
        {loading && activeTab === 'overview' ? (
          <LoadingSpinner />
        ) : (
          <>
            {activeTab === 'overview' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TournamentOverview overview={overview} />
              </ScrollView>
            )}
            {activeTab === 'fixtures' && (
              <TournamentFixtures
                tournamentId={tournamentId}
                sportId={sportId || overview?.sportId}
                doubleWicket={doubleWicket ?? overview?.doubleWicket}
              />
            )}
            {activeTab === 'teams' && (
              <TournamentTeams 
                tournamentId={tournamentId} 
                sportId={sportId || overview?.sportId} 
              />
            )}
            {activeTab === 'points' && (
              <ScrollView contentContainerStyle={styles.scrollContent}>
                <TournamentPoints 
                  tournamentId={tournamentId} 
                  sport={sportName} 
                />
              </ScrollView>
            )}
            {activeTab === 'stats' && (
              <TournamentStatsTab
                tournamentId={tournamentId}
                sport={sportName || 'cricket'}
              />
            )}
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#dc2626',
    paddingTop: 16,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  iconButton: {
    padding: 4,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  tabsContainer: {
    paddingHorizontal: 8,
    paddingBottom: 0,
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: 'white',
  },
  tabText: {
    color: '#fca5a5',
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  activeTabText: {
    color: 'white',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
});

export default DetailedTournamentScreen;
