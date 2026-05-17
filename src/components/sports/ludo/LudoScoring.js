import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from "@react-navigation/native";
import FavouritePlayerModal from "../cricket/modals/FavouritePlayerModal";
import Media from "../cricket/modals/Media";
import config from "../../../../config";
import {
  PanelWrapper,
  PanelHeading,
  WizardHeader,
  UI_CLASSES,
} from "../common/ScoringUI";

function useMatchTimer(startTime, status) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!startTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.floor((Date.now() - startTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startTime, status]);
  return {
    mins: String(Math.floor(elapsed / 60)).padStart(2, "0"),
    secs: String(elapsed % 60).padStart(2, "0"),
  };
}

function HomeRunDots({ count, max, color = "#fde047" }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: max }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, { backgroundColor: i < count ? color : 'transparent' }]}
        />
      ))}
    </View>
  );
}

export default function LudoScoring({
  matchId,
  team1Id,
  team2Id,
  team1Name,
  team2Name,
  format = "1v1",
  players1 = [],
  players2 = [],
  status,
  scorerId,
  mediaScorerUsername,
}) {
  const navigation = useNavigation();
  const socketRef = useRef(null);
  const isAdminRef = useRef(false);

  const PROP_MAX = format === "2v2" ? 8 : 4;

  const [score, setScore] = useState({
    team1HomeRuns: 0,
    team2HomeRuns: 0,
    maxHomeRuns: PROP_MAX,
    status: "LIVE",
    winnerTeamId: null,
    matchStartTime: null,
    ludoEvents: [],
  });

  const [activeTab, setActiveTab] = useState("Scoring");
  const [toast, setToast] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [modalVisible, setModalVisible] = useState(null);
  const [showFav, setShowFav] = useState(false);
  const [mediaId, setMediaId] = useState(null);

  const timer = useMatchTimer(score.matchStartTime, score.status);
  const isCompleted = score.status === "COMPLETED";
  const MAX_HOME_RUNS = score.maxHomeRuns || PROP_MAX;

  useEffect(() => {
    const checkRole = async () => {
      try {
        const uStr = await AsyncStorage.getItem("account");
        if (uStr) {
          const u = JSON.parse(uStr);
          if (u.role === "ADMIN" || u.role === "SCORER" || u.username === scorerId) {
            isAdminRef.current = true;
          }
        }
      } catch (e) {}
    };
    checkRole();

    if (status === "COMPLETED") {
      setActiveTab("Scoring");
      setShowFav(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let socketBase = config.SOCKET_URL;
    if (!socketBase && config.BASE_URL) {
      socketBase = config.BASE_URL.replace(/^http/, 'ws').replace(/\/api$/, '');
    }
    const wsPath = socketBase.endsWith('/ws') ? '' : '/ws';
    const socketUrl = `${socketBase}${wsPath}?matchId=${matchId}`;
    const ws = new WebSocket(socketUrl);

    ws.onopen = () => {
      socketRef.current = ws;
      showToast("🔴 Live connected", "success");
    };
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      setScore((prev) => ({ ...prev, ...d }));
      setWaiting(false);
      if (d.comment === "UNDO") showToast("↩ Undo done", "info");
      if (d.status === "COMPLETED") {
        showToast("🎲 Match Complete!", "info");
        setShowFav(true);
      }
    };
    ws.onerror = () => showToast("WebSocket error", "error");
    ws.onclose = () => (socketRef.current = null);
    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const send = (payload) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      showToast("Not connected", "error");
      return;
    }
    setWaiting(true);
    socketRef.current.send(JSON.stringify({ matchId, ...payload }));
  };

  const recordHomeRun = (teamId) => {
    send({ eventType: "HOME_RUN", teamId, maxHomeRuns: PROP_MAX });
    setModalVisible(null);
  };

  const winnerName = score.winnerTeamId === team1Id ? team1Name : score.winnerTeamId === team2Id ? team2Name : null;
  const loserName = score.winnerTeamId === team1Id ? team2Name : score.winnerTeamId === team2Id ? team1Name : null;

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="🎲 Ludo" />

      {isCompleted ? (
        <View style={styles.completedCard}>
          <Text style={styles.completedEmoji}>🏆</Text>
          <Text style={styles.completedTitle}>
            {winnerName ? `${winnerName} Wins!` : "Match Completed!"}
          </Text>
          {loserName && (
            <Text style={styles.loserText}>❌ {loserName} loses</Text>
          )}
          <View style={styles.completedSummaryRow}>
            <Text style={styles.completedSummaryText}>
              {team1Name}: {score.team1HomeRuns}/{MAX_HOME_RUNS} 🏠
            </Text>
            <Text style={styles.completedSummaryText}>
              {team2Name}: {score.team2HomeRuns}/{MAX_HOME_RUNS} 🏠
            </Text>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.scoreboard}>
            <View style={styles.scoreBox}>
              <Text style={styles.scoreValue}>{score.team1HomeRuns}</Text>
              <Text style={styles.teamSubText} numberOfLines={1}>{team1Name}</Text>
              <HomeRunDots count={score.team1HomeRuns} max={MAX_HOME_RUNS} />
              <Text style={styles.homeRunStatus}>{score.team1HomeRuns}/{MAX_HOME_RUNS} 🏠</Text>
            </View>

            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
              <Text style={styles.timerText}>{timer.mins}:{timer.secs}</Text>
            </View>

            <View style={styles.scoreBox}>
              <Text style={styles.scoreValue}>{score.team2HomeRuns}</Text>
              <Text style={styles.teamSubText} numberOfLines={1}>{team2Name}</Text>
              <HomeRunDots count={score.team2HomeRuns} max={MAX_HOME_RUNS} />
              <Text style={styles.homeRunStatus}>{score.team2HomeRuns}/{MAX_HOME_RUNS} 🏠</Text>
            </View>
          </View>

          {isAdminRef.current && (
            <View style={[styles.adminPad, waiting && styles.disabledPad]}>
              {!modalVisible && (
                <>
                  <TouchableOpacity
                    style={UI_CLASSES.primaryBtn}
                    onPress={() => setModalVisible("pick_team")}
                  >
                    <Text style={UI_CLASSES.primaryBtnText}>🏠 HOME RUN</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.undoBtn}
                    onPress={() => send({ undo: true })}
                  >
                    <Icon name="rotate-ccw" size={18} color="white" style={{ marginRight: 8 }} />
                    <Text style={styles.undoBtnText}>UNDO</Text>
                  </TouchableOpacity>
                </>
              )}

              {modalVisible === "pick_team" && (
                <View style={styles.wizardCard}>
                  <WizardHeader title="🏠 Whose Home Run?" onClose={() => setModalVisible(null)} />
                  <TouchableOpacity
                    style={UI_CLASSES.confirmBtn}
                    onPress={() => recordHomeRun(team1Id)}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>🏠 {team1Name} ({score.team1HomeRuns}/{MAX_HOME_RUNS})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[UI_CLASSES.confirmBtn, { marginTop: 12 }]}
                    onPress={() => recordHomeRun(team2Id)}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>🏠 {team2Name} ({score.team2HomeRuns}/{MAX_HOME_RUNS})</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {!isCompleted && (
            <View style={styles.targetContainer}>
              <Text style={styles.targetText}>First to {MAX_HOME_RUNS} home runs wins 🏆</Text>
              {format === "2v2" && (
                <Text style={styles.targetSubText}>(2 players × 4 pieces each)</Text>
              )}
            </View>
          )}
        </>
      )}
    </PanelWrapper>
  );

  const renderEvents = () => (
    <PanelWrapper>
      <PanelHeading title="Events" />
      <View style={styles.eventsList}>
        {!score.ludoEvents?.length && (
          <Text style={styles.emptyText}>No events yet</Text>
        )}
        {score.ludoEvents?.map((ev, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.eventItem}
            onPress={() => ev.id && setMediaId(ev.id)}
          >
            <Text style={styles.eventEmoji}>
              {ev.eventType === "HOME_RUN" ? "🏠" : ev.eventType === "WIN" ? "🏆" : "🏁"}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.eventTitle}>{ev.eventType?.replace(/_/g, " ")}</Text>
              <Text style={styles.eventSubtitle}>
                {ev.teamId === team1Id ? team1Name : team2Name}
              </Text>
            </View>
            {ev.id && <Icon name="camera" size={16} color="#0ea5e9" />}
          </TouchableOpacity>
        ))}
      </View>
    </PanelWrapper>
  );

  const renderInfo = () => (
    <PanelWrapper>
      <PanelHeading title="Match Info" />
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status:</Text>
          <Text style={styles.infoValue}>{score.status}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Format:</Text>
          <Text style={styles.infoValue}>{format.toUpperCase()}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Timer:</Text>
          <Text style={styles.infoValue}>{timer.mins}:{timer.secs}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Target:</Text>
          <Text style={styles.infoValue}>{MAX_HOME_RUNS} home runs</Text>
        </View>
        {isCompleted && winnerName && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Winner:</Text>
            <Text style={styles.infoValue}>🏆 {winnerName}</Text>
          </View>
        )}

        {players1.length > 0 && (
          <View style={styles.playerListSection}>
            <Text style={styles.sectionHeader}>{team1Name} Players:</Text>
            {players1.map((p) => (
              <Text key={p.id} style={styles.playerItem}>• {p.name}</Text>
            ))}
          </View>
        )}
        {players2.length > 0 && (
          <View style={styles.playerListSection}>
            <Text style={styles.sectionHeader}>{team2Name} Players:</Text>
            {players2.map((p) => (
              <Text key={p.id} style={styles.playerItem}>• {p.name}</Text>
            ))}
          </View>
        )}
      </View>
    </PanelWrapper>
  );

  return (
    <View style={styles.container}>
      {toast && (
        <View style={[styles.toast, { backgroundColor: toast.type === 'error' ? '#ef4444' : toast.type === 'success' ? '#22c55e' : '#334155' }]}>
          <Text style={styles.toastText}>{toast.msg}</Text>
        </View>
      )}

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🎲 Ludo — {format.toUpperCase()}</Text>
      </View>

      <View style={styles.tabBar}>
        {["Scoring", "Events", "Info"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.tabBtn, activeTab === item && styles.tabBtnActive]}
            onPress={() => setActiveTab(item)}
          >
            <Text style={[styles.tabBtnText, activeTab === item && styles.tabBtnTextActive]}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scrollContent}>
        {activeTab === "Scoring" && renderScoring()}
        {activeTab === "Events" && renderEvents()}
        {activeTab === "Info" && renderInfo()}
      </ScrollView>

      {showFav && (
        <FavouritePlayerModal
          matchId={matchId}
          team1Id={team1Id}
          team2Id={team2Id}
          team1Name={team1Name}
          team2Name={team2Name}
          team1Players={players1}
          team2Players={players2}
          onClose={() => {
            setShowFav(false);
            setActiveTab("Info");
          }}
          visible={showFav}
        />
      )}

      {mediaId && (
        <Media
          ballId={mediaId}
          matchId={matchId}
          onClose={() => setMediaId(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    height: 64,
    paddingHorizontal: 16,
  },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: '600', marginLeft: 12 },
  toast: {
    position: 'absolute',
    top: 50,
    left: '10%',
    width: '80%',
    zIndex: 1000,
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  toastText: { color: 'white', fontWeight: 'bold' },
  tabBar: { flexDirection: 'row', padding: 16, gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#dc2626' },
  tabBtnText: { color: '#4b5563', fontWeight: '600' },
  tabBtnTextActive: { color: 'white' },
  scrollContent: { flex: 1 },

  completedCard: {
    padding: 24,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: 24,
    alignItems: 'center',
  },
  completedEmoji: { fontSize: 40, marginBottom: 8 },
  completedTitle: { fontSize: 24, fontWeight: '900', color: '#c2410c' },
  loserText: { color: '#ef4444', fontSize: 14, fontWeight: '600', marginTop: 4 },
  completedSummaryRow: { flexDirection: 'row', gap: 20, marginTop: 12 },
  completedSummaryText: { color: '#9a3412', fontWeight: 'bold', fontSize: 13 },

  scoreboard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#c2410c', // orange-700
    borderRadius: 24,
    padding: 16,
    marginVertical: 12,
  },
  scoreBox: { flex: 1, alignItems: 'center' },
  scoreValue: { color: 'white', fontSize: 40, fontWeight: '900' },
  teamSubText: { color: '#ffedd5', fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  homeRunStatus: { color: '#fdba74', fontSize: 12, marginTop: 4 },
  vsContainer: { paddingHorizontal: 12, alignItems: 'center' },
  vsText: { color: '#fdba74', fontWeight: 'bold', fontSize: 12 },
  timerText: { color: 'white', fontSize: 12, marginTop: 4 },

  adminPad: { gap: 12 },
  disabledPad: { opacity: 0.5 },
  undoBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  undoBtnText: { color: 'white', fontWeight: '900', fontSize: 18 },
  wizardCard: { backgroundColor: '#9a3412', padding: 16, borderRadius: 16 },

  targetContainer: { marginTop: 12, alignItems: 'center' },
  targetText: { color: '#9ca3af', fontSize: 12 },
  targetSubText: { color: '#9ca3af', fontSize: 11, marginTop: 2 },

  dotsRow: { flexDirection: 'row', gap: 4, justifyContent: 'center', marginTop: 4, flexWrap: 'wrap' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: 'white' },

  eventsList: { gap: 8 },
  emptyText: { color: '#94a3b8', textAlign: 'center', paddingVertical: 20 },
  eventItem: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    padding: 12,
    backgroundColor: '#f9fafb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eventEmoji: { fontSize: 20 },
  eventTitle: { fontWeight: 'bold', fontSize: 14, textTransform: 'capitalize' },
  eventSubtitle: { fontSize: 12, color: '#64748b' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoLabel: { fontWeight: 'bold', color: '#4b5563' },
  infoValue: { fontWeight: '900', color: '#111827' },
  playerListSection: { marginTop: 12 },
  sectionHeader: { fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  playerItem: { color: '#4b5563', marginLeft: 8, fontSize: 13 },
});
