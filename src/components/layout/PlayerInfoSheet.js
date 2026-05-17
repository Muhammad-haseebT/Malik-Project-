import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Modal, FlatList,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import axios from "axios";
import { ip as BASE_URL } from "../../../config";
import { getData } from "../../utils/storage";

/**
 * PlayerInfoSheet – bottom-sheet style modal showing the logged-in player's
 * profile photo, jersey number, sports, team history, tournaments, and
 * total matches played.
 *
 * Props:
 *   visible  {boolean}  – controls Modal visibility
 *   onClose  {function} – close callback
 */
export default function PlayerInfoSheet({ visible, onClose }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState(null);

  // Load account from AsyncStorage on mount
  useEffect(() => {
    getData("account").then(acc => setAccount(acc || null));
  }, []);

  // Fetch player info whenever sheet opens
  useEffect(() => {
    if (visible && account?.playerId) {
      setLoading(true);
      axios
        .get(`${BASE_URL}player/${account.playerId}/info`)
        .then(res => {
          setInfo(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error("PlayerInfoSheet fetch error:", err);
          setLoading(false);
        });
    }
  }, [visible, account?.playerId]);

  const initials = info?.playerName?.[0]?.toUpperCase() || "?";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Dimmed backdrop */}
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

      {/* Sheet */}
      <View style={styles.sheet}>
        {/* Handle bar */}
        <View style={styles.handle} />

        {/* Close button */}
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Icon name="x" size={20} color="#6b7280" />
        </TouchableOpacity>

        {!account?.playerId ? (
          <View style={styles.centerBox}>
            <Text style={styles.notPlayerText}>You are not registered as a player.</Text>
          </View>
        ) : loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#dc2626" />
            <Text style={styles.loadingText}>Loading info…</Text>
          </View>
        ) : !info ? (
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>Failed to load player info.</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {/* ─── Profile Header ─── */}
            <View style={styles.profileRow}>
              {info.profilePhotoUrl ? (
                <Image source={{ uri: info.profilePhotoUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
              )}
              <View style={styles.profileInfo}>
                <Text style={styles.playerName}>{info.playerName}</Text>
                <Text style={styles.jersey}>Jersey #{info.jerseyNumber ?? "N/A"}</Text>
                <Text style={styles.sports}>
                  {info.sports?.join(", ") || "No sports"}
                </Text>
              </View>
            </View>

            {/* ─── Total Matches ─── */}
            <View style={styles.statsBox}>
              <Text style={styles.statsLabel}>TOTAL MATCHES PLAYED</Text>
              <Text style={styles.statsValue}>{info.totalMatchesPlayed ?? 0}</Text>
            </View>

            {/* ─── Teams ─── */}
            <Text style={styles.sectionTitle}>TEAMS ({info.teams?.length ?? 0})</Text>
            {info.teams?.length > 0 ? (
              info.teams.map((t, i) => (
                <View key={i} style={styles.listRow}>
                  <Text style={styles.listPrimary}>{t.teamName}</Text>
                  <View style={styles.listRight}>
                    <Text style={styles.listSecondary}>{t.tournamentName}</Text>
                    <Text style={styles.listSport}>{t.sport}</Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>Not part of any team yet</Text>
            )}

            {/* ─── Tournaments ─── */}
            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
              TOURNAMENTS ({info.tournaments?.length ?? 0})
            </Text>
            {info.tournaments?.length > 0 ? (
              info.tournaments.map((t, i) => (
                <View key={i} style={[styles.listRow, { borderBottomWidth: i < info.tournaments.length - 1 ? 1 : 0 }]}>
                  <Text style={styles.listPrimary}>{t.name}</Text>
                  <View style={[
                    styles.statusBadge,
                    t.status === "ONGOING" ? styles.badgeGreen : styles.badgeGray,
                  ]}>
                    <Text style={[
                      styles.statusText,
                      t.status === "ONGOING" ? styles.statusGreen : styles.statusGray,
                    ]}>
                      {t.status}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No tournaments joined</Text>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    paddingHorizontal: 20,
    paddingBottom: 32,
    paddingTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 12,
  },
  handle: {
    width: 44,
    height: 4,
    backgroundColor: "#e5e7eb",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  closeBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    padding: 4,
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  notPlayerText: { fontSize: 14, color: "#6b7280", textAlign: "center" },
  loadingText: { marginTop: 12, fontSize: 14, color: "#9ca3af" },
  errorText: { fontSize: 14, color: "#dc2626", textAlign: "center" },
  content: { paddingTop: 4, paddingBottom: 16 },
  // Profile
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    marginBottom: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: "#dc2626",
  },
  avatarFallback: {
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: { fontSize: 26, fontWeight: "800", color: "#dc2626" },
  profileInfo: { flex: 1 },
  playerName: { fontSize: 18, fontWeight: "800", color: "#1f2937" },
  jersey: { fontSize: 13, color: "#6b7280", marginTop: 2 },
  sports: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  // Stats box
  statsBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  statsLabel: { fontSize: 10, fontWeight: "700", color: "#9ca3af", letterSpacing: 0.8, textTransform: "uppercase" },
  statsValue: { fontSize: 32, fontWeight: "900", color: "#dc2626", marginTop: 2 },
  // Section
  sectionTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#374151",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  listRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f9fafb",
  },
  listPrimary: { fontSize: 14, fontWeight: "600", color: "#1f2937", flex: 1 },
  listRight: { alignItems: "flex-end" },
  listSecondary: { fontSize: 12, color: "#6b7280" },
  listSport: { fontSize: 11, color: "#dc2626", fontWeight: "600", marginTop: 1 },
  emptyText: { fontSize: 13, color: "#9ca3af", fontStyle: "italic", paddingVertical: 6 },
  // Tournament status badges
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeGreen: { backgroundColor: "#dcfce7" },
  badgeGray: { backgroundColor: "#f3f4f6" },
  statusText: { fontSize: 10, fontWeight: "700" },
  statusGreen: { color: "#16a34a" },
  statusGray: { color: "#6b7280" },
});
