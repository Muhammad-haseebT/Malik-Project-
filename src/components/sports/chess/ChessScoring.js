import React, { useCallback, useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from "@react-navigation/native";
import { getPlayersByTeamId } from "../../../api/teamApi";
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

  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

const RESULT_LABELS = {
  CHECKMATE: "Checkmate",
  RESIGN: "Resignation",
  TIMEOUT: "Timeout",
  STALEMATE: "Stalemate",
  DRAW_AGREED: "Draw by Agreement",
};

export default function ChessScoring({
  matchId,
  status,
  team1Id,
  team2Id,
  team1Name,
  team2Name,
  scorerId,
  mediaScorerUsername,
}) {
  const navigation = useNavigation();
  const socketRef = useRef(null);
  const isAdminRef = useRef(false);

  const [score, setScore] = useState({
    status: "LIVE",
    resultType: null,
    isDraw: false,
    winnerTeamId: null,
    matchStartTime: null,
    chessEvents: [],
  });

  const [activeTab, setActiveTab] = useState("Scoring");
  const [toast, setToast] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [mediaId, setMediaId] = useState(null);

  const [pendingWinner, setPendingWinner] = useState(null);
  const [pendingDraw, setPendingDraw] = useState(false);
  const [team1P, setTeam1P] = useState([]);
  const [team2P, setTeam2P] = useState([]);
  const [showFavModal, setShowFavModal] = useState(false);

  const matchTimer = useMatchTimer(score.matchStartTime, score.status);
  const isCompleted = score.status === "COMPLETED";

  const fetchPlayers = useCallback(async () => {
    if (!team1Id || !team2Id) return;
    const [a, b] = await Promise.all([
      getPlayersByTeamId(team1Id),
      getPlayersByTeamId(team2Id),
    ]);
    setTeam1P(a || []);
    setTeam2P(b || []);
  }, [team1Id, team2Id]);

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
      setShowFavModal(true);
      fetchPlayers();
    }
  }, [fetchPlayers, scorerId, status]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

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
        showToast("♟️ Match Complete!", "info");
        setShowFavModal(true);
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

  const selectWinner = (teamId, teamName) => {
    setPendingDraw(false);
    setPendingWinner({ id: teamId, name: teamName });
  };

  const selectDraw = () => {
    setPendingWinner(null);
    setPendingDraw(true);
  };

  const confirmWin = () => {
    send({ eventType: "CHECKMATE", teamId: pendingWinner.id });
    setPendingWinner(null);
  };

  const confirmDraw = () => {
    send({ eventType: "DRAW_AGREED" });
    setPendingDraw(false);
  };

  const cancelPending = () => {
    setPendingWinner(null);
    setPendingDraw(false);
  };

  const winnerName = score.winnerTeamId === team1Id ? team1Name : score.winnerTeamId === team2Id ? team2Name : null;
  const loserName = score.winnerTeamId === team1Id ? team2Name : score.winnerTeamId === team2Id ? team1Name : null;
  const pendingLoserName = pendingWinner?.id === team1Id ? team2Name : team1Name;
  const resultLabel = RESULT_LABELS[score.resultType] || score.resultType;

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Live Chess" />

      {isCompleted ? (
        <View style={styles.completedCard}>
          {score.isDraw ? (
            <>
              <Text style={styles.completedEmoji}>🤝</Text>
              <Text style={styles.completedTitle}>It's a Draw!</Text>
              <Text style={styles.completedSub}>
                {team1Name} vs {team2Name}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.completedEmoji}>🏆</Text>
              <Text style={styles.completedTitle}>
                {winnerName ? `${winnerName} Wins!` : "Match Completed!"}
              </Text>
              {loserName && (
                <Text style={styles.loserText}>❌ {loserName} loses</Text>
              )}
            </>
          )}
          {resultLabel && (
            <Text style={styles.resultTypeLabel}>via {resultLabel}</Text>
          )}
        </View>
      ) : (
        <>
          <View style={styles.scoreboard}>
            <View style={styles.scoreTeam}>
              <Text style={styles.teamNameText}>{team1Name}</Text>
            </View>
            <View style={styles.vsContainer}>
              <Icon name="clock" size={18} color="#94a3b8" />
              <Text style={styles.timerText}>{matchTimer}</Text>
              <Text style={styles.vsText}>VS</Text>
            </View>
            <View style={styles.scoreTeam}>
              <Text style={styles.teamNameText}>{team2Name}</Text>
            </View>
          </View>

          {isAdminRef.current && (
            <View style={[styles.adminPad, waiting && styles.disabledPad]}>
              {!pendingWinner && !pendingDraw && (
                <View style={styles.recordBox}>
                  <Text style={styles.recordTitle}>🏆 Record Result</Text>
                  <TouchableOpacity
                    style={UI_CLASSES.confirmBtn}
                    onPress={() => selectWinner(team1Id, team1Name)}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>{team1Name} Wins</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[UI_CLASSES.confirmBtn, { marginTop: 12 }]}
                    onPress={() => selectWinner(team2Id, team2Name)}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>{team2Name} Wins</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.drawBtn}
                    onPress={selectDraw}
                  >
                    <Text style={styles.drawBtnText}>🤝 Draw</Text>
                  </TouchableOpacity>
                </View>
              )}

              {pendingWinner && (
                <View style={styles.confirmBox}>
                  <WizardHeader title="✅ Confirm Result" onClose={cancelPending} />
                  <View style={styles.confirmDetails}>
                    <Text style={styles.winnerConfirmText}>
                      🏆 {pendingWinner.name} <Text style={styles.whiteText}>wins</Text>
                    </Text>
                    <Text style={styles.loserConfirmText}>
                      ❌ {pendingLoserName} <Text style={styles.whiteText}>loses</Text>
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.confirmActionBtn} onPress={confirmWin}>
                    <Text style={styles.confirmActionBtnText}>✅ Confirm Win</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelBtn} onPress={cancelPending}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              )}

              {pendingDraw && (
                <View style={styles.confirmBox}>
                  <WizardHeader title="🤝 Confirm Draw" onClose={cancelPending} />
                  <View style={styles.confirmDetails}>
                    <Text style={styles.drawConfirmText}>
                      🤝 {team1Name} <Text style={styles.whiteText}>vs</Text> {team2Name}
                    </Text>
                    <Text style={styles.drawConfirmSub}>
                      Draw by Agreement — both teams get 1 point
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.drawActionBtn} onPress={confirmDraw}>
                    <Text style={styles.drawActionBtnText}>✅ Confirm Draw</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelBtn} onPress={cancelPending}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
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
        {score.chessEvents?.length === 0 && (
          <Text style={styles.emptyText}>No events yet</Text>
        )}
        {score.chessEvents?.map((ev, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.eventItem}
            onPress={() => ev.id && setMediaId(ev.id)}
          >
            <Text style={styles.eventEmoji}>
              {ev.eventType === "CHECKMATE" ? "♟️" : (ev.eventType === "DRAW_AGREED" || ev.eventType === "STALEMATE" ? "🤝" : "🏁")}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.eventTitle}>
                {RESULT_LABELS[ev.eventType] || ev.eventType?.replace(/_/g, " ")}
              </Text>
              {ev.teamName && (
                <Text style={styles.eventSubtitle}>{ev.teamName}</Text>
              )}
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
          <Text style={styles.infoLabel}>Timer:</Text>
          <Text style={styles.infoValue}>{matchTimer}</Text>
        </View>
        {isCompleted && (
          <>
            {score.isDraw ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Result:</Text>
                <Text style={styles.infoValue}>🤝 Draw</Text>
              </View>
            ) : (
              <>
                {winnerName && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Winner:</Text>
                    <Text style={styles.infoValue}>🏆 {winnerName}</Text>
                  </View>
                )}
                {loserName && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Loser:</Text>
                    <Text style={styles.infoValue}>❌ {loserName}</Text>
                  </View>
                )}
              </>
            )}
            {resultLabel && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Via:</Text>
                <Text style={styles.infoValue}>{resultLabel}</Text>
              </View>
            )}
          </>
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
        <Text style={styles.headerTitle}>♟️ Chess Match</Text>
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

      {showFavModal && (
        <FavouritePlayerModal
          matchId={matchId}
          onClose={() => {
            setShowFavModal(false);
            setActiveTab("Info");
          }}
          visible={showFavModal}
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
    backgroundColor: '#1e293b', // slate-800
    height: 64,
    paddingHorizontal: 16,
  },
  headerTitle: { color: 'white', fontSize: 22, fontWeight: '600', marginLeft: 12 },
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
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  tabBtnActive: { backgroundColor: '#1e293b', borderColor: '#1e293b' },
  tabBtnText: { color: '#4b5563', fontWeight: '600' },
  tabBtnTextActive: { color: 'white' },
  scrollContent: { flex: 1 },

  completedCard: {
    padding: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    backgroundColor: 'white',
  },
  completedEmoji: { fontSize: 40, marginBottom: 8 },
  completedTitle: { fontSize: 24, fontWeight: '900', color: '#334155' },
  completedSub: { color: '#64748b', fontSize: 14, fontWeight: '600' },
  loserText: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  resultTypeLabel: { color: '#94a3b8', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 2, marginTop: 4 },

  scoreboard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 24,
    padding: 20,
    marginVertical: 12,
  },
  scoreTeam: { flex: 1, alignItems: 'center' },
  teamNameText: { color: 'white', fontWeight: '900', fontSize: 18, textAlign: 'center' },
  vsContainer: { alignItems: 'center', paddingHorizontal: 16 },
  timerText: { color: '#cbd5e1', fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  vsText: { color: 'white', fontWeight: '900', fontSize: 24, marginTop: 4 },

  adminPad: { gap: 12 },
  disabledPad: { opacity: 0.5 },
  recordBox: { backgroundColor: '#1e293b', padding: 16, borderRadius: 16 },
  recordTitle: { color: 'white', fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 2, textAlign: 'center', marginBottom: 12 },
  drawBtn: { backgroundColor: '#eab308', padding: 12, borderRadius: 8, marginTop: 12, alignItems: 'center' },
  drawBtnText: { color: 'white', fontWeight: '900', fontSize: 14 },

  confirmBox: { backgroundColor: '#1e293b', padding: 16, borderRadius: 16, gap: 12 },
  confirmDetails: { backgroundColor: '#334155', borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  winnerConfirmText: { color: '#4ade80', fontWeight: '900', fontSize: 16 },
  loserConfirmText: { color: '#f87171', fontWeight: '900', fontSize: 16 },
  whiteText: { color: 'white' },
  drawConfirmText: { color: '#facc15', fontWeight: '900', fontSize: 16 },
  drawConfirmSub: { color: '#cbd5e1', fontSize: 10, textAlign: 'center' },
  confirmActionBtn: { backgroundColor: '#16a34a', padding: 12, borderRadius: 8, alignItems: 'center' },
  confirmActionBtnText: { color: 'white', fontWeight: '900', fontSize: 14 },
  drawActionBtn: { backgroundColor: '#eab308', padding: 12, borderRadius: 8, alignItems: 'center' },
  drawActionBtnText: { color: 'white', fontWeight: '900', fontSize: 14 },
  cancelBtn: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 12, borderRadius: 8, alignItems: 'center' },
  cancelBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

  eventsList: { gap: 8 },
  emptyText: { color: '#94a3b8', textAlign: 'center', paddingVertical: 20 },
  eventItem: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 16, padding: 12, backgroundColor: '#f9fafb', flexDirection: 'row', alignItems: 'center', gap: 12 },
  eventEmoji: { fontSize: 20 },
  eventTitle: { fontWeight: 'bold', fontSize: 14, textTransform: 'capitalize' },
  eventSubtitle: { fontSize: 12, color: '#64748b' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoLabel: { fontWeight: 'bold', color: '#4b5563' },
  infoValue: { fontWeight: '900', color: '#111827' },
});
