import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Image, Alert, ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/Feather";
import { getAccountFavouriteMedia, toggleFavouriteMedia } from "../api/mediaApi";

export default function FavouriteMediaScreen() {
  const navigation = useNavigation();
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accountId, setAccountId] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem("account").then(raw => {
      if (!raw) { navigation.replace("Login"); return; }
      const acc = JSON.parse(raw);
      setAccountId(acc?.id ?? null);
    });
  }, []);

  useEffect(() => {
    if (accountId !== null) {
      if (!accountId) { navigation.replace("Login"); return; }
      fetchFavourites();
    }
  }, [accountId]);

  const fetchFavourites = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAccountFavouriteMedia(accountId);
      setMediaList(data || []);
    } catch (e) {
      console.error("Error fetching favourites:", e);
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  const handleRemove = async (item) => {
    // Optimistic remove
    setMediaList(prev => prev.filter(m => m.id !== item.id));
    try {
      // The backend toggleFavouriteMedia requires a valid matchId.
      const matchIdFallback = item.matchId || item.match?.id || 1;
      await toggleFavouriteMedia(accountId, item.id, matchIdFallback);
    } catch (e) {
      console.error("Error removing favourite:", e);
      fetchFavourites(); // revert on failure
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Image source={{ uri: item.url }} style={styles.image} resizeMode="cover" />
      <TouchableOpacity style={styles.heartBtn} onPress={() => handleRemove(item)}>
        <Icon name="heart" size={18} color="#ef4444" />
      </TouchableOpacity>
      {item.comment ? (
        <View style={styles.captionWrap}>
          <Text style={styles.caption} numberOfLines={2}>{item.comment}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color="white" />
        </TouchableOpacity>
        <Icon name="heart" size={20} color="white" style={{ marginRight: 8 }} />
        <Text style={styles.headerTitle}>My Favourite Media</Text>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#dc2626" />
        </View>
      ) : mediaList.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>🤍</Text>
          <Text style={styles.emptyTitle}>No favourites yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the heart icon on match media to save clips here!
          </Text>
        </View>
      ) : (
        <FlatList
          data={mediaList}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listPad}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6" },
  header: {
    backgroundColor: "#dc2626", padding: 16, flexDirection: "row",
    alignItems: "center", elevation: 4,
  },
  backBtn: { padding: 4, marginRight: 8 },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "700", flex: 1 },
  centerBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: "#374151", marginBottom: 6 },
  emptySubtitle: { fontSize: 14, color: "#6b7280", textAlign: "center" },
  listPad: { padding: 12 },
  row: { gap: 10 },
  card: {
    flex: 1, maxWidth: "48%", backgroundColor: "white",
    borderRadius: 12, overflow: "hidden", marginBottom: 10,
    elevation: 2, shadowColor: "#000", shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 }, shadowRadius: 4,
  },
  image: { width: "100%", height: 150 },
  heartBtn: {
    position: "absolute", top: 8, right: 8,
    backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 20,
    padding: 7, elevation: 3,
  },
  captionWrap: { padding: 8 },
  caption: { fontSize: 12, color: "#374151" },
});
