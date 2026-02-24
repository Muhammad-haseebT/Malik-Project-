import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LoadingSpinner from './LoadingSpinner';

const TournamentDetailComponent = ({
  option,
  navigate,
  name,
  tournaments,
  seasonID,
  sportID,
  loading,
  mediaData = [],
  onLoadMore,
  hasMore,
  loadingMore,
}) => {
  const [activeTab, setActiveTab] = useState('tournaments'); // 'tournaments' | 'media'
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);

  const handleBack = () => {
    if (navigate.canGoBack()) {
      navigate.goBack();
    } else {
      navigate.navigate('Main');
    }
  };

  const handleTournamentPress = tournament => {
    if (option === 'season') {
      navigate.navigate('SportTournamentDetail', {
        sportID: tournament.sportId,
        seasonID: seasonID,
        seasonName: name,
      });
    } else {
      navigate.navigate('DetailedTournament', {
        tournamentId: tournament.id,
        tournamentName: tournament.name,
      });
    }
  };

  const handleAdd = () => {
    if (option === 'season') {
      navigate.navigate('SportSelection', { seasonID: seasonID }); // Assuming SportSelection exists or reusing navigation
    } else {
      navigate.navigate('CreateTournament', {
        seasonID: seasonID,
        sportID: sportID,
        type: 'create',
      });
    }
  };

  const openMediaViewer = index => {
    setSelectedMediaIndex(index);
    setViewerVisible(true);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{name}</Text>

        {/* Tabs in Header */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            onPress={() => setActiveTab('tournaments')}
            style={[
              styles.tab,
              activeTab === 'tournaments' && styles.activeTab,
            ]}
          >
            <Icon
              name="home"
              size={20}
              color={activeTab === 'tournaments' ? 'white' : '#fca5a5'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('media')}
            style={[styles.tab, activeTab === 'media' && styles.activeTab]}
          >
            <Icon
              name="images"
              size={20}
              color={activeTab === 'media' ? 'white' : '#fca5a5'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Banner Image Placeholder */}
      <View style={styles.banner}>
        <Icon name="trophy" size={40} color="rgba(255,255,255,0.5)" />
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>
          {activeTab === 'tournaments' ? name : 'Media Gallery'}
        </Text>

        {activeTab === 'tournaments' ? (
          <>
            <FlatList
              data={tournaments}
              keyExtractor={item =>
                (option === 'season' ? item.sportId : item.id).toString()
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.card}
                  onPress={() => handleTournamentPress(item)}
                >
                  <View style={styles.cardContent}>
                    <Text style={styles.tournamentName}>{item.name}</Text>
                    {option === 'season' && (
                      <Text style={styles.countText}>
                        ({item.tournamentCount})
                      </Text>
                    )}
                    <Icon name="chevron-forward" size={20} color="#9ca3af" />
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                loading ? (
                  <LoadingSpinner />
                ) : (
                  <Text style={styles.emptyText}>No tournaments found.</Text>
                )
              }
              contentContainerStyle={{ paddingBottom: 80 }}
            />
            <TouchableOpacity style={styles.fab} onPress={handleAdd}>
              <Icon name="add" size={30} color="white" />
            </TouchableOpacity>
          </>
        ) : (
          <FlatList
            data={mediaData}
            keyExtractor={(item, index) => index.toString()}
            numColumns={3}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                onPress={() => openMediaViewer(index)}
                style={styles.mediaItem}
              >
                <Image source={{ uri: item.url }} style={styles.mediaImage} />
              </TouchableOpacity>
            )}
            onEndReached={onLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              loadingMore && <ActivityIndicator size="small" color="#dc2626" />
            }
            ListEmptyComponent={
              !loadingMore && (
                <Text style={styles.emptyText}>No media available.</Text>
              )
            }
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </View>

      {/* Simple Modal for Media Viewing */}
      <Modal
        visible={viewerVisible}
        transparent={true}
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setViewerVisible(false)}
          >
            <Icon name="close" size={30} color="white" />
          </TouchableOpacity>
          {mediaData.length > 0 && (
            <Image
              source={{ uri: mediaData[selectedMediaIndex]?.url }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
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
    paddingBottom: 40, // Space for banner overlap
    elevation: 4,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 10,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 10,
  },
  tab: {
    padding: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: 'white',
  },
  banner: {
    height: 100,
    backgroundColor: '#15803d', // green-700
    marginHorizontal: 16,
    marginTop: -30,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#fca5a5',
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
  countText: {
    color: '#dc2626',
    fontWeight: 'bold',
    marginRight: 'auto',
    marginLeft: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    marginTop: 20,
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
  },
  mediaItem: {
    flex: 1 / 3,
    aspectRatio: 1,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#e5e7eb',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
  },
  fullImage: {
    width: '100%',
    height: '80%',
  },
});

export default TournamentDetailComponent;
