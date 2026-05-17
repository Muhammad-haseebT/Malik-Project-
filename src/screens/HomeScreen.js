import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
  FlatList,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Navbar from '../components/Navbar';
import SportFilter from '../components/common/SportFilter';
import MatchCard from '../components/common/MatchCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getMatchBySportAndStatus } from '../api/matchApi';
import { getData } from '../utils/storage';

const HomeScreen = () => {
  const [live, setLive] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [searchLive, setSearchLive] = useState([]);
  const [searchUpcoming, setSearchUpcoming] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState('All');
  const [carouselIndex, setCarouselIndex] = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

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
        setRole(account.role?.toUpperCase() || '');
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
            <View style={styles.titleRow}>
              <Animated.View style={[styles.pulseDot, { opacity: pulseAnim }]} />
              <Animated.View style={[styles.pulseDotInner, { opacity: pulseAnim }]} />
              <Text style={styles.sectionTitle}>Live Matches</Text>
              {role === 'ADMIN' && (
                <View style={styles.adminBadge}>
                  <Text style={styles.adminBadgeText}>Admin Mode</Text>
                </View>
              )}
            </View>

            {searchLive.length === 0 ? (
              <View style={styles.noLiveMatchesContainer}>
                <Text style={styles.noData}>No live matches right now</Text>
              </View>
            ) : (
              <View>
                <FlatList
                  data={searchLive.slice(0, 3)}
                  keyExtractor={item => item.id.toString()}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(event) => {
                    const index = Math.round(event.nativeEvent.contentOffset.x / Dimensions.get('window').width);
                    setCarouselIndex(index);
                  }}
                  renderItem={({ item }) => (
                    <View style={{ width: Dimensions.get('window').width - 32 }}>
                      <MatchCard
                        title={item.tournamentName}
                        team1={item.team1Name}
                        team2={item.team2Name}
                        extra={item.status}
                        sportId={item.sportId}
                        onClick={() => handleClick(item)}
                      />
                    </View>
                  )}
                />
                {searchLive.slice(0, 3).length > 1 && (
                  <View style={styles.dotsContainer}>
                    {searchLive.slice(0, 3).map((_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.dot,
                          carouselIndex === index ? styles.activeDot : styles.inactiveDot
                        ]}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}

            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Upcoming Matches</Text>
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
                  sportId={match.sportId}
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
    color: '#1f2937',
  },
  adminBadge: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 10,
  },
  adminBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 10,
  },
  pulseDot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#f87171',
    left: -2,
    top: 6,
  },
  pulseDotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ef4444',
    marginRight: 8,
  },
  noLiveMatchesContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  dot: {
    height: 6,
    borderRadius: 3,
    marginHorizontal: 3,
  },
  activeDot: {
    width: 20,
    backgroundColor: '#ef4444',
  },
  inactiveDot: {
    width: 6,
    backgroundColor: '#d1d5db',
  },
  noData: {
    color: '#9ca3af',
    fontWeight: '500',
    fontStyle: 'italic',
  },
});

export default HomeScreen;
