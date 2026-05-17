import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/Ionicons';
import LoadingSpinner from '../components/common/LoadingSpinner';
import CricketPlayerStats from '../components/features/stats/CricketPlayerStats';
import FutsalPlayerStats from '../components/features/stats/FutsalPlayerStats';
import VolleyballPlayerStats from '../components/features/stats/VolleyballPlayerStats';
import BadmintonPlayerStats from '../components/features/stats/BadmintonPlayerStats';
import TableTennisPlayerStats from '../components/features/stats/TableTennisPlayerStats';
import LudoPlayerStats from '../components/features/stats/LudoPlayerStats';
import ChessPlayerStats from '../components/features/stats/ChessPlayerStats';
import TugOfWarPlayerStats from '../components/features/stats/TugOfWarPlayerStats';
import { getData } from '../utils/storage';
import {
  getPlayerStats,
  getPlayerTournamentStats,
  getTournamentNamesandIds,
} from '../api/statsApi';

const SPORTS = [
  { key: "cricket", label: "Cricket", emoji: "🏏" },
  { key: "futsal", label: "Futsal", emoji: "⚽" },
  { key: "volleyball", label: "Volleyball", emoji: "🏐" },
  { key: "badminton", label: "Badminton", emoji: "🏸" },
  { key: "table tennis", label: "Table Tennis", emoji: "🏓" },
  { key: "ludo", label: "Ludo", emoji: "🎲" },
  { key: "chess", label: "Chess", emoji: "♟️" },
  { key: "tug of war", label: "Tug Of War", emoji: "💪" },
];

const StatsComponent = ({ activeSport, stats }) => {
  const s = activeSport?.toLowerCase().replace(/ /g, '');
  if (s === 'futsal') return <FutsalPlayerStats stats={stats} />;
  if (s === 'volleyball') return <VolleyballPlayerStats stats={stats} />;
  if (s === 'badminton') return <BadmintonPlayerStats stats={stats} />;
  if (s === 'tabletennis') return <TableTennisPlayerStats stats={stats} />;
  if (s === 'ludo') return <LudoPlayerStats stats={stats} />;
  if (s === 'chess') return <ChessPlayerStats stats={stats} />;
  if (s === 'tugofwar') return <TugOfWarPlayerStats stats={stats} />;
  return <CricketPlayerStats stats={stats} />;
};

const StatsScreen = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [overallStats, setOverallStats] = useState(null);
  const [tournamentStats, setTournamentStats] = useState(null);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [activeView, setActiveView] = useState('overall'); // 'overall' | 'tournament'
  const [selectedSport, setSelectedSport] = useState('cricket');
  const [playerId, setPlayerId] = useState(null);
  const [tournamentLoading, setTournamentLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const account = await getData('account');
        if (account?.playerId) {
          setPlayerId(account.playerId);
          const [statsResponse, tournamentsResponse] = await Promise.all([
            getPlayerStats(account.playerId),
            getTournamentNamesandIds(),
          ]);

          setOverallStats(statsResponse);

          // Transform tournaments array from [{id: name}] to [{id: 'id', name: 'name'}]
          const transformedTournaments = tournamentsResponse.map(item => {
            const id = Object.keys(item)[0];
            const name = item[id];
            return { id, name };
          });
          setTournaments(transformedTournaments);
        } else {
          console.log('No player ID found in account');
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
        Alert.alert('Error', 'Failed to load statistics.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleTournamentChange = async tournamentId => {
    setSelectedTournament(tournamentId);
    if (!tournamentId) {
      setTournamentStats(null);
      return;
    }

    try {
      setTournamentLoading(true);
      const stats = await getPlayerTournamentStats(playerId, tournamentId);
      setTournamentStats(stats);
    } catch (error) {
      console.error('Error fetching tournament stats:', error);
      Alert.alert('Error', 'Failed to load tournament statistics.');
    } finally {
      setTournamentLoading(false);
    }
  };

  const handleSportChange = async (sportKey) => {
    setSelectedSport(sportKey);
    if (activeView === 'overall' && playerId) {
      try {
        setLoading(true);
        const statsResponse = await getPlayerStats(playerId, sportKey);
        setOverallStats(statsResponse);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
  };

  const currentStats = activeView === 'overall' ? overallStats : tournamentStats;
  const detectedSport = currentStats?.sport?.toLowerCase() || 'cricket';
  const activeSport = activeView === 'overall' ? selectedSport : detectedSport;

  if (loading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.openDrawer()}
          style={styles.menuButton}
        >
          <Icon name="menu" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Stats</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* View Selector */}
        <View style={styles.selectorContainer}>
          <TouchableOpacity
            style={[
              styles.viewButton,
              activeView === 'overall' && styles.activeButton,
            ]}
            onPress={() => setActiveView('overall')}
          >
            <Text
              style={[
                styles.viewText,
                activeView === 'overall' && styles.activeText,
              ]}
            >
              Overall Stats
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.viewButton,
              activeView === 'tournament' && styles.activeButton,
            ]}
            onPress={() => setActiveView('tournament')}
          >
            <Text
              style={[
                styles.viewText,
                activeView === 'tournament' && styles.activeText,
              ]}
            >
              By Tournament
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sport Selector (Overall only) */}
        {activeView === 'overall' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.sportSelector}
          >
            {SPORTS.map(({ key, label, emoji }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.sportChip,
                  selectedSport === key && styles.activeSportChip,
                ]}
                onPress={() => handleSportChange(key)}
              >
                <Text
                  style={[
                    styles.sportText,
                    selectedSport === key && styles.activeSportText,
                  ]}
                >
                  {emoji} {label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Tournament Selector (Tournament only) */}
        {activeView === 'tournament' && (
          <View style={styles.pickerContainer}>
            <Text style={styles.label}>Select Tournament</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={selectedTournament}
                onValueChange={handleTournamentChange}
              >
                <Picker.Item label="Choose a tournament..." value="" />
                {tournaments.map(t => (
                  <Picker.Item key={t.id} label={t.name} value={t.id} />
                ))}
              </Picker>
            </View>
          </View>
        )}

        {/* content */}
        {tournamentLoading ? (
          <LoadingSpinner />
        ) : (
          <>
            {activeView === 'tournament' && !selectedTournament ? (
              <View style={styles.placeholder}>
                <Icon name="trophy-outline" size={64} color="#d1d5db" />
                <Text style={styles.placeholderText}>
                  Select a tournament to view stats
                </Text>
              </View>
            ) : (
              <>
                {currentStats ? (
                  <StatsComponent activeSport={activeSport} stats={currentStats} />
                ) : (
                  <Text style={styles.placeholderText}>No stats available</Text>
                )}
              </>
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
  header: {
    backgroundColor: '#dc2626',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
  },
  menuButton: {
    padding: 4,
    marginRight: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  selectorContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    padding: 4,
    elevation: 1,
  },
  viewButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeButton: {
    backgroundColor: '#dc2626',
  },
  viewText: {
    color: '#374151',
    fontWeight: '600',
  },
  activeText: {
    color: 'white',
  },
  sportSelector: {
    marginBottom: 16,
    flexDirection: 'row',
  },
  sportChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    marginRight: 8,
    elevation: 1,
  },
  activeSportChip: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  disabledChip: {
    backgroundColor: '#f3f4f6',
    opacity: 0.6,
  },
  sportText: {
    color: '#374151',
    fontWeight: '600',
  },
  activeSportText: {
    color: 'white',
  },
  disabledText: {
    color: '#9ca3af',
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  placeholderText: {
    color: '#6b7280',
    marginTop: 16,
    fontSize: 16,
  },
});

export default StatsScreen;
