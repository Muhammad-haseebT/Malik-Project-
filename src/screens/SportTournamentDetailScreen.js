import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from '@react-navigation/native';
import { getTournamentsBySport } from '../api/seasonApi';
import { getMediaBySportId } from '../api/mediaApi';
import TournamentDetailComponent from '../components/TournamentDetailComponent';

const SportTournamentDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { sportID, seasonID, seasonName } = route.params || {};

  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mediaData, setMediaData] = useState([]);
  const [mediaPage, setMediaPage] = useState(0);
  const [hasMoreMedia, setHasMoreMedia] = useState(true);
  const [loadingMoreMedia, setLoadingMoreMedia] = useState(false);
  const MEDIA_PAGE_SIZE = 6;

  const fetchTournaments = async () => {
    setLoading(true);
    try {
      const response = await getTournamentsBySport(sportID, seasonID);
      setTournaments(response || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTournaments();
      loadMoreMedia();
    }, [sportID, seasonID]),
  );

  const loadMoreMedia = async () => {
    if (loadingMoreMedia || !hasMoreMedia) return;

    setLoadingMoreMedia(true);
    try {
      const response = await getMediaBySportId(
        sportID,
        mediaPage,
        MEDIA_PAGE_SIZE,
      );

      if (response && response.length > 0) {
        setMediaData(prev => [...prev, ...response]);
        setMediaPage(prev => prev + 1);
        if (response.length < MEDIA_PAGE_SIZE) {
          setHasMoreMedia(false);
        }
      } else {
        setHasMoreMedia(false);
      }
    } catch (error) {
      console.error('Error fetching media:', error);
      setHasMoreMedia(false);
    } finally {
      setLoadingMoreMedia(false);
    }
  };

  return (
    <View style={styles.container}>
      <TournamentDetailComponent
        option="sport"
        navigate={navigation}
        name={seasonName}
        tournaments={tournaments}
        seasonID={seasonID}
        sportID={sportID}
        loading={loading}
        mediaData={mediaData}
        onLoadMore={loadMoreMedia}
        hasMore={hasMoreMedia}
        loadingMore={loadingMoreMedia}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
});

export default SportTournamentDetailScreen;
