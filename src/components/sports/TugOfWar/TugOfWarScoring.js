import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from "@react-navigation/native";
import { getPlayersByTeamId } from "../../../api/teamApi";
import Media from "../cricket/modals/Media";
import FavouritePlayerModal from "../cricket/modals/FavouritePlayerModal";
import config from "../../../../config";
import {
  PanelWrapper,
  PanelHeading,
  ScoreCircles,
  UI_CLASSES,
} from "../common/ScoringUI";

function useRoundTimer(roundStartTime, status) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!roundStartTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.floor((Date.now() - roundStartTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [roundStartTime, status]);
  return {
    mins: String(Math.floor(elapsed / 60)).padStart(2, "0"),
    secs: String(elapsed % 60).padStart(2, "0"),
    elapsed,
  };
}

export default function TugOfWarScoring({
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
    team1Rounds: 0,
    team2Rounds: 0,
    currentRound: 1,
    roundsToWin: 3,
    totalRounds: 5,
    status: "LIVE",
    roundStartTime: null,
    tugOfWarEvents: [],
    comment: "",
  });

  const [team1P, setTeam1P] = useState([]);
  const [team2P, setTeam2P] = useState([]);
  const [activeTab, setActiveTab] = useState("Scoring");
  const [toast, setToast] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [mediaId, setMediaId] = useState(null);
  const [showFav, setShowFav] = useState(false);
  const [confirmTeam, setConfirmTeam] = useState(null);

  const timer = useRoundTimer(score.roundStartTime, score.status);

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
    (async () => {
      if (!team1Id || !team2Id) return;
      const [a, b] = await Promise.all([
        getPlayersByTeamId(team1Id),
        getPlayersByTeamId(team2Id),
      ]);
      setTeam1P(a || []);
      setTeam2P(b || []);
    })();
  }, [team1Id, team2Id]);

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
      setScore((p) => ({ ...p, ...d }));
      setWaiting(false);
      if (d.comment === "UNDO") showToast("↩ Undo done", "info");
      if (d.status === "COMPLETED") {
        showToast("🏆 Match Complete!", "info");
        setTimeout(() => setShowFav(true), 1500);
      }
    };
    ws.onerror = () => showToast("WebSocket error", "error");
    ws.onclose = () => (socketRef.current = null);
    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (payload) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      showToast("Not connected", "error");
      return;
    }
    setWaiting(true);
    socketRef.current.send(JSON.stringify({ matchId, ...payload }));
  };

  const recordRoundWin = (teamId) => {
    send({ eventType: "ROUND_WIN", winnerTeamId: teamId });
    setConfirmTeam(null);
  };

  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const isCompleted = score.status === "COMPLETED";
  const rtw = score.roundsToWin || 3;
  const totalR = score.totalRounds || rtw * 2 - 1;
  const roundLabel = `Round ${score.currentRound} of ${totalR}`;
  const winnerName = (score.team1Rounds || 0) >= rtw ? team1Name : (score.team2Rounds || 0) >= rtw ? team2Name : null;

  const t1Pct = Math.min(100, ((score.team1Rounds || 0) / rtw) * 100);
  const t2Pct = Math.min(100, ((score.team2Rounds || 0) / rtw) * 100);

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Tug of War" />

      {isCompleted ? (
        <View style={styles.completedCard}>
          <Icon name="award" size={64} color="#eab308" style={styles.trophyIcon} />
          <Text style={styles.completedTitle}>Match Completed!</Text>
          <View style={styles.finalScoreRow}>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#3b82f6'}]}>{team1Name}</Text>
              <ScoreCircles size="lg" won={score.team1Rounds || 0} toWin={rtw} color="#3b82f6" />
            </View>
            <Text style={styles.finalRoundsScore}>{score.team1Rounds} – {score.team2Rounds}</Text>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#f43f5e'}]}>{team2Name}</Text>
              <ScoreCircles size="lg" won={score.team2Rounds || 0} toWin={rtw} color="#f43f5e" />
            </View>
          </View>
          {winnerName && (
            <View style={styles.winnerBadge}>
              <Text style={styles.winnerBadgeText}>💪 {winnerName} Wins!</Text>
            </View>
          )}
        </View>
      ) : (
        <>
          <View style={styles.timerBox}>
            <Text style={styles.roundLabel}>{roundLabel}</Text>
            <Text style={styles.timerText}>{timer.mins}:{timer.secs}</Text>
          </View>

          <View style={styles.scoreboard}>
            <View style={styles.scoreBox}>
              <Text style={[styles.scoreTeamName, {color: '#3b82f6'}]} numberOfLines={1}>{team1Name}</Text>
              <ScoreCircles size="lg" won={score.team1Rounds || 0} toWin={rtw} color="#3b82f6" />
              <Text style={styles.roundsCountText}>{score.team1Rounds}</Text>
            </View>

            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
              <Text style={styles.vsSubText}>rounds</Text>
            </View>

            <View style={styles.scoreBox}>
              <Text style={[styles.scoreTeamName, {color: '#f43f5e'}]} numberOfLines={1}>{team2Name}</Text>
              <ScoreCircles size="lg" won={score.team2Rounds || 0} toWin={rtw} color="#f43f5e" />
              <Text style={styles.roundsCountText}>{score.team2Rounds}</Text>
            </View>
          </View>

          {/* Rope Visualization */}
          <View style={styles.ropeTrack}>
            <View style={[styles.ropeBar, styles.ropeBarT1, { width: `${t1Pct / 2}%` }]} />
            <View style={[styles.ropeBar, styles.ropeBarT2, { width: `${t2Pct / 2}%` }]} />
            <View style={styles.ropeOverlay}>
              <Text style={styles.ropeOverlayText}>🪢 ROPE</Text>
            </View>
          </View>
          <Text style={styles.targetHint}>First to {rtw} rounds wins</Text>

          {/* Admin Controls */}
          {!confirmTeam && isAdminRef.current && (
            <View style={[styles.actionPad, waiting && styles.disabledPad]}>
              <Text style={styles.actionPadTitle}>💪 Who Won This Round?</Text>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => setConfirmTeam(team1Id)}>
                <Text style={UI_CLASSES.primaryBtnText}>🔵 {team1Name} Won Round</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => setConfirmTeam(team2Id)}>
                <Text style={UI_CLASSES.primaryBtnText}>🔴 {team2Name} Won Round</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.undoBtn} onPress={() => send({ undo: true })}>
                <Icon name="rotate-ccw" size={18} color="#dc2626" style={{marginRight: 8}} />
                <Text style={styles.undoBtnText}>UNDO LAST ROUND</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.endMatchBtn} onPress={() => send({ eventType: "END_MATCH" })}>
                <Text style={styles.endMatchBtnText}>🏁 End Match</Text>
              </TouchableOpacity>
            </View>
          )}

          {confirmTeam && isAdminRef.current && (
            <View style={styles.confirmCard}>
              <Text style={styles.confirmTitle}>Confirm: <Text style={{color: '#facc15'}}>{confirmTeam === team1Id ? team1Name : team2Name}</Text> won this round?</Text>
              <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => recordRoundWin(confirmTeam)}>
                <Text style={UI_CLASSES.confirmBtnText}>✅ YES — Record Round Win</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setConfirmTeam(null)}>
                <Text style={UI_CLASSES.backBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </PanelWrapper>
  );

  const renderEvents = () => (
    <PanelWrapper>
      <PanelHeading title="Match Timeline" />
      <View style={styles.eventsList}>
        {score.tugOfWarEvents?.slice().reverse().map((ev, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.eventItem}
            onPress={() => ev.id && setMediaId(ev.id)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.eventTitle}>
                {ev.eventType === "ROUND_WIN" ? "💪 Round Win" : ev.eventType === "END_MATCH" ? "🏁 Match End" : ev.eventType}
              </Text>
              {ev.winnerTeamName && <Text style={styles.eventWinner}>{ev.winnerTeamName}</Text>}
              {ev.roundDurationSeconds && (
                <Text style={styles.eventDuration}>Duration: {Math.floor(ev.roundDurationSeconds / 60)}m {ev.roundDurationSeconds % 60}s</Text>
              )}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.eventRoundLabel}>Round {ev.roundNumber}</Text>
              {ev.id && <Icon name="camera" size={16} color="#0ea5e9" style={{ marginTop: 8 }} />}
            </View>
          </TouchableOpacity>
        ))}
        {(!score.tugOfWarEvents || score.tugOfWarEvents.length === 0) && (
          <Text style={styles.emptyText}>No events yet</Text>
        )}
      </View>
    </PanelWrapper>
  );

  const renderInfo = () => (
    <PanelWrapper>
      <PanelHeading title="Match Information" />
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Match ID</Text>
          <Text style={styles.infoValue}>#{matchId}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status</Text>
          <Text style={styles.infoValue}>{score.status}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Current Round</Text>
          <Text style={styles.infoValue}>{score.currentRound}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Rounds to Win</Text>
          <Text style={styles.infoValue}>{rtw}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Best of</Text>
          <Text style={styles.infoValue}>{totalR}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Timer</Text>
          <Text style={styles.infoValue}>{timer.mins}:{timer.secs}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Scorer ID</Text>
          <Text style={styles.infoValue}>{scorerId || "N/A"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Media Scorer</Text>
          <Text style={styles.infoValue}>{mediaScorerUsername || "N/A"}</Text>
        </View>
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
        <Text style={styles.headerTitle}>Match Center</Text>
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
          onClose={() => setShowFav(false)}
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
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#dc2626', height: 64, paddingHorizontal: 16 },
  headerTitle: { color: 'white', fontSize: 22, fontWeight: '600', marginLeft: 12 },
  toast: { position: 'absolute', top: 50, left: '10%', width: '80%', zIndex: 1000, padding: 12, borderRadius: 16, alignItems: 'center' },
  toastText: { color: 'white', fontWeight: 'bold' },
  tabBar: { flexDirection: 'row', padding: 16, gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#f3f4f6', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  tabBtnActive: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  tabBtnText: { color: '#4b5563', fontWeight: '600' },
  tabBtnTextActive: { color: 'white' },
  scrollContent: { flex: 1 },

  completedCard: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fef3c7', borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 16 },
  trophyIcon: { marginBottom: 8 },
  completedTitle: { fontSize: 24, fontWeight: '900', color: '#dc2626', marginBottom: 16 },
  finalScoreRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 20 },
  finalTeamBox: { alignItems: 'center', gap: 8 },
  finalTeamName: { fontSize: 14, fontWeight: 'bold' },
  finalRoundsScore: { fontSize: 32, fontWeight: '900', color: '#111827' },
  winnerBadge: { backgroundColor: '#facc15', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 99 },
  winnerBadgeText: { fontWeight: '900', fontSize: 18, color: '#713f12' },

  timerBox: { alignItems: 'center', marginBottom: 16 },
  roundLabel: { fontSize: 18, fontWeight: 'bold', color: '#64748b' },
  timerText: { fontSize: 36, fontWeight: '900', color: '#d97706' },

  scoreboard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  scoreBox: { flex: 1, alignItems: 'center', gap: 8 },
  scoreTeamName: { fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  roundsCountText: { fontSize: 32, fontWeight: '900' },
  vsContainer: { alignItems: 'center' },
  vsText: { fontSize: 24, fontWeight: '900', color: '#cbd5e1' },
  vsSubText: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold' },

  ropeTrack: { height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0', position: 'relative', marginBottom: 8 },
  ropeBar: { position: 'absolute', top: 0, bottom: 0 },
  ropeBarT1: { left: 0, backgroundColor: '#60a5fa', borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  ropeBarT2: { right: 0, backgroundColor: '#fb7185', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  ropeOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ropeOverlayText: { fontSize: 12, fontWeight: '900', color: '#475569' },
  targetHint: { fontSize: 12, color: '#94a3b8', textAlign: 'center', marginBottom: 20 },

  actionPad: { backgroundColor: '#dc2626', padding: 16, borderRadius: 20, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  actionPadTitle: { color: 'white', fontWeight: '900', textAlign: 'center', fontSize: 18, marginBottom: 8 },
  undoBtn: { backgroundColor: 'white', padding: 12, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  undoBtnText: { color: '#dc2626', fontWeight: '900', fontSize: 16 },
  endMatchBtn: { backgroundColor: 'white', padding: 8, borderRadius: 10, alignItems: 'center' },
  endMatchBtnText: { color: '#dc2626', fontWeight: 'bold', fontSize: 14 },
  disabledPad: { opacity: 0.5 },

  confirmCard: { backgroundColor: '#dc2626', padding: 20, borderRadius: 20, gap: 16 },
  confirmTitle: { color: 'white', fontWeight: '900', textAlign: 'center', fontSize: 18 },

  eventsList: { gap: 12 },
  eventItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#f8fafc', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  eventTitle: { fontWeight: 'bold', fontSize: 16, color: '#dc2626' },
  eventWinner: { fontSize: 14, fontWeight: 'bold', color: '#475569', marginTop: 2 },
  eventDuration: { fontSize: 12, color: '#94a3b8', marginTop: 4 },
  eventRoundLabel: { fontWeight: '900', color: '#94a3b8' },
  emptyText: { textAlign: 'center', padding: 40, color: '#94a3b8', fontWeight: 'bold' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  infoLabel: { fontWeight: 'bold', color: '#64748b' },
  infoValue: { fontWeight: '900', color: '#1e293b' },
});
