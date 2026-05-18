import React, { useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  Dimensions 
} from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import LoadingSpinner from "../../common/LoadingSpinner";
import MediaViewer from "../../common/MediaViewer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { useNavigation } from "@react-navigation/native";

const { width } = Dimensions.get('window');

export default function TournamentDetailComponent({
  option,
  name,
  tournaments,
  seasonID,
  loading,
  sportID,
  mediaData = [],
  onLoadMore,
  hasMore,
  loadingMore,
}) {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState("tournaments"); // 'tournaments' | 'media'
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("account").then(res => {
      if (res) {
        const account = JSON.parse(res);
        setIsAdmin(account?.role?.toUpperCase() === "ADMIN");
      }
    });
  }, []);

  const handleAddSports = () => {
    navigation.navigate("SportsSelection", { seasonID: seasonID });
  };
  
  const handleAddTournament = () => {
    navigation.navigate("CreateTournament", {
      seasonID: seasonID,
      sportID: sportID,
      doubleWicket: false,
    });
  };

  const openMediaViewer = (index) => {
    setViewerIndex(index);
    setIsViewerOpen(true);
  };

  const handleScroll = (event) => {
    if (!onLoadMore || !hasMore || loadingMore) return;
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
    if (isCloseToBottom) {
      onLoadMore();
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        onScroll={handleScroll} 
        scrollEventThrottle={400}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{name}</Text>

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => setActiveTab("tournaments")}
            >
              <Icon 
                name="home" 
                size={24} 
                color={activeTab === "tournaments" ? "white" : "#fecaca"} 
                style={activeTab === "tournaments" ? styles.tabIconActive : {}}
              />
              {activeTab === "tournaments" && <View style={styles.activeIndicator} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => setActiveTab("media")}
            >
              <Icon 
                name="play-circle" 
                size={24} 
                color={activeTab === "media" ? "white" : "#fecaca"} 
                style={activeTab === "media" ? styles.tabIconActive : {}}
              />
              {activeTab === "media" && <View style={styles.activeIndicator} />}
            </TouchableOpacity>
          </View>

          {/* Image */}
          <View style={styles.bannerContainer}>
            <Image
              source={require("../../../assets/banner.png")}
              style={styles.bannerImage}
            />
          </View>
        </View>

        {/* Content Section */}
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>
            {activeTab === "tournaments" ? name : "Media Gallery"}
          </Text>

          {activeTab === "tournaments" ? (
            /* Tournament List */
            <View style={styles.listContainer}>
              {loading ? (
                <View style={styles.loadingContainer}>
                  <LoadingSpinner size="large" />
                </View>
              ) : tournaments && tournaments.length > 0 ? (
                tournaments.map((tournament) => (
                  <TouchableOpacity
                    key={option === "season" ? tournament.sportId : tournament.id}
                    style={styles.tournamentCard}
                    onPress={() =>
                      option === "season"
                        ? navigation.navigate("SportTournamentDetail", {
                            sportID: tournament.sportId,
                            seasonID: seasonID,
                            seasonName: name,
                          })
                        : navigation.navigate("DetailedTournament", {
                            tournamentId: tournament.id,
                            tournamentName: tournament.name,
                            sportId: sportID,
                            doubleWicket: tournament.doubleWicket,
                          })
                    }
                  >
                    <Text style={styles.tournamentName}>{tournament.name}</Text>
                    {option === "season" && (
                      <Text style={styles.tournamentCount}>{tournament.tournamentCount}</Text>
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyText}>No Tournaments Found</Text>
              )}
            </View>
          ) : (
            /* Media Gallery Grid */
            <View style={styles.mediaGallery}>
              <View style={styles.mediaGrid}>
                {mediaData && mediaData.length > 0 ? (
                  mediaData.map((media, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.mediaItem}
                      onPress={() => openMediaViewer(index)}
                    >
                      <Image
                        source={{ uri: media.url }}
                        style={styles.mediaImage}
                      />
                      <View style={styles.mediaOverlay}>
                        <Icon name="image" size={24} color="rgba(255,255,255,0.7)" />
                      </View>
                    </TouchableOpacity>
                  ))
                ) : !loadingMore ? (
                  <View style={styles.emptyMediaContainer}>
                    <Icon name="image" size={48} color="#d1d5db" />
                    <Text style={styles.emptyMediaText}>No media available</Text>
                  </View>
                ) : null}
              </View>

              {/* Loading More Indicator */}
              {loadingMore && (
                <View style={styles.loadingMoreContainer}>
                  <LoadingSpinner size="small" />
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-left" size={20} color="white" />
      </TouchableOpacity>

      {/* Add Button - Only for Admins and tournaments tab */}
      {isAdmin && activeTab === "tournaments" && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() =>
            option === "season" ? handleAddSports() : handleAddTournament()
          }
        >
          <Icon name="plus" size={28} color="white" />
        </TouchableOpacity>
      )}

      <MediaViewer
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        mediaData={mediaData}
        initialIndex={viewerIndex}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80, // Space for FAB
  },
  header: {
    backgroundColor: '#dc2626', // red-600
    paddingTop: 48, // To accommodate absolute back button
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  headerTitle: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
  },
  tabIconActive: {
    transform: [{ scale: 1.1 }],
  },
  activeIndicator: {
    height: 4,
    width: 4,
    backgroundColor: 'white',
    borderRadius: 2,
    marginTop: 4,
  },
  bannerContainer: {
    width: '100%',
    height: 128,
    backgroundColor: '#15803d', // green-700
    borderRadius: 8,
    overflow: 'hidden',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  content: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#1f2937',
  },
  listContainer: {
    marginTop: 8,
  },
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
  },
  tournamentCard: {
    borderWidth: 1,
    borderColor: '#fca5a5', // red-300
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    backgroundColor: 'white',
  },
  tournamentName: {
    fontWeight: '600',
    color: '#1f2937',
    fontSize: 16,
  },
  tournamentCount: {
    color: '#4b5563',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#4b5563',
    marginTop: 24,
    fontSize: 16,
  },
  mediaGallery: {
    flex: 1,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  mediaItem: {
    width: (width - 48 - 16) / 2, // (screen width - horizontal padding - gap) / 2
    aspectRatio: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  mediaOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0, // In React Native, hover effects are tricky. We can just show it or not. Let's hide it normally or show a faint icon.
  },
  emptyMediaContainer: {
    width: '100%',
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMediaText: {
    color: '#6b7280',
    fontWeight: '500',
    marginTop: 12,
  },
  loadingMoreContainer: {
    height: 40,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#dc2626',
    padding: 8,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    zIndex: 10,
  },
  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#dc2626',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
