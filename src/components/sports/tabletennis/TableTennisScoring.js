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
  WizardHeader,
  ScoreCircles,
  UI_CLASSES,
} from "../common/ScoringUI";

const EV = {
  POINT: { icon: "🏓", label: "Point" },
  SMASH: { icon: "💥", label: "Smash" },
  SERVICE_ACE: { icon: "🎯", label: "Service Ace" },
  EDGE_BALL: { icon: "🎱", label: "Edge Ball" },
  NET_FAULT: { icon: "🔴", label: "Net Fault" },
  OUT: { icon: "⚡", label: "Out" },
  SERVICE_FAULT: { icon: "🟠", label: "Service Fault" },
  END_GAME: { icon: "🔔", label: "Game End" },
};

const SCORE_TYPES = [
  { key: "POINT", emoji: "🏓", label: "Rally Point", desc: "Team wins rally" },
  { key: "SMASH", emoji: "💥", label: "Smash", desc: "Winner via smash" },
  { key: "SERVICE_ACE", emoji: "🎯", label: "Service Ace", desc: "Direct ace" },
  { key: "EDGE_BALL", emoji: "🎱", label: "Edge Ball", desc: "Legal edge" },
];

const FAULT_TYPES = [
  { key: "NET_FAULT", emoji: "🔴", label: "Net Fault", desc: "Opponent gets point" },
  { key: "OUT", emoji: "⚡", label: "Ball Out", desc: "Opponent gets point" },
  { key: "SERVICE_FAULT", emoji: "🟠", label: "Service Fault", desc: "Opponent gets point" },
];

function useGameTimer(gameStartTime, status) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!gameStartTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.floor((Date.now() - gameStartTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [gameStartTime, status]);
  return {
    mins: String(Math.floor(elapsed / 60)).padStart(2, "0"),
    secs: String(elapsed % 60).padStart(2, "0"),
  };
}

function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(item => String(item.id) === String(value));

  return (
    <View style={styles.pickerWrapper}>
      <TouchableOpacity 
        style={UI_CLASSES.selectCls} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? selectedItem.name : placeholder}
        </Text>
        <Icon name="chevron-down" size={20} color="#dc2626" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="x" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.pickerOption}
                  onPress={() => {
                    onValueChange(item.id);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    String(value) === String(item.id) && styles.pickerOptionTextSelected
                  ]}>
                    {item.name}
                  </Text>
                  {String(value) === String(item.id) && (
                    <Icon name="check" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function TableTennisScoring({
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
    team1Points: 0,
    team2Points: 0,
    team1Games: 0,
    team2Games: 0,
    currentGame: 1,
    status: "LIVE",
    gamesToWin: 4,
    pointsPerGame: 11,
    maxPoints: 0,
    pointsToWin: 11,
    gameStartTime: null,
    tableTennisEvents: [],
    comment: "",
  });

  const [team1P, setTeam1P] = useState([]);
  const [team2P, setTeam2P] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [wizStep, setWizStep] = useState(1);
  const [selEvent, setSelEvent] = useState(null);
  const [selTeam, setSelTeam] = useState(null);
  const [selPlayer, setSelPlayer] = useState(null);
  const [activeTab, setActiveTab] = useState("Scoring");
  const [toast, setToast] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [mediaId, setMediaId] = useState(null);
  const [showFav, setShowFav] = useState(false);

  const timer = useGameTimer(score.gameStartTime, score.status);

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
      if (d.team1Players?.length) setTeam1P(d.team1Players);
      if (d.team2Players?.length) setTeam2P(d.team2Players);
      setScore((p) => ({
        ...p,
        ...d,
        team1Games: Number(d.team1Games ?? p.team1Games),
        team2Games: Number(d.team2Games ?? p.team2Games),
      }));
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

  const closeModal = () => {
    setActiveModal(null);
    setWizStep(1);
    setSelEvent(null);
    setSelTeam(null);
    setSelPlayer(null);
  };

  const submitEvent = (skipPlayer = false) => {
    if (!selEvent || !selTeam) return;
    const p = { eventType: selEvent, teamId: selTeam };
    if (selPlayer && !skipPlayer) p.playerId = selPlayer;
    send(p);
    closeModal();
  };

  const activePlayers = () => (selTeam === team1Id ? team1P : team2P);
  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const isCompleted = score.status === "COMPLETED";
  const gtw = Number(score.gamesToWin) || 4;
  const maxGames = gtw * 2 - 1;
  const totalPlayed = (Number(score.team1Games) || 0) + (Number(score.team2Games) || 0);
  const isDecider = totalPlayed === maxGames - 1;
  const gameLabel = isDecider ? "Decider" : `Game ${score.currentGame}`;
  const ptw = score.pointsToWin || 11;

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Live Scoring" />

      {isCompleted ? (
        <View style={styles.completedContainer}>
          <Icon name="award" size={64} color="#eab308" style={styles.trophyIcon} />
          <Text style={styles.completedTitle}>Match Completed!</Text>
          
          <View style={styles.finalScoreRow}>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#3b82f6'}]}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Games) || 0} toWin={gtw} color="#3b82f6" />
            </View>
            <Text style={styles.finalGamesScore}>{score.team1Games} – {score.team2Games}</Text>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#f43f5e'}]}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Games) || 0} toWin={gtw} color="#f43f5e" />
            </View>
          </View>

          <View style={styles.winnerBadge}>
            <Text style={styles.winnerBadgeText}>
              {score.team1Games > score.team2Games ? `🏆 ${team1Name} Wins!` : `🏆 ${team2Name} Wins!`}
            </Text>
          </View>

          <TouchableOpacity style={styles.timelineBtn} onPress={() => setActiveTab("Events")}>
            <Text style={styles.timelineBtnText}>View Full Timeline →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.timerContainer}>
            <Text style={styles.timerText}>{gameLabel} — {timer.mins}:{timer.secs}</Text>
          </View>

          <View style={styles.scoreboard}>
            <View style={styles.scoreBox}>
              <Text style={[styles.scoreTeamName, {color: '#3b82f6'}]} numberOfLines={1}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Games) || 0} toWin={gtw} color="#3b82f6" />
            </View>

            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreText}>{score.team1Points}</Text>
              <Text style={styles.scoreSeparator}>-</Text>
              <Text style={styles.scoreText}>{score.team2Points}</Text>
            </View>

            <View style={styles.scoreBox}>
              <Text style={[styles.scoreTeamName, {color: '#f43f5e'}]} numberOfLines={1}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Games) || 0} toWin={gtw} color="#f43f5e" />
            </View>
          </View>

          <View style={styles.infoStrip}>
            <Text style={styles.infoStripText}>Games: <Text style={[styles.bold, {color: '#dc2626'}]}>{score.team1Games}–{score.team2Games}</Text></Text>
            <Text style={styles.infoStripText}>Target: <Text style={[styles.bold, {color: '#3b82f6'}]}>{ptw}</Text></Text>
          </View>

          {score.team1Points >= score.pointsPerGame - 1 && score.team2Points >= score.pointsPerGame - 1 && (
            <View style={styles.deuceCard}>
              <Text style={styles.deuceText}>⚔️ DEUCE — Lead by 2 to win</Text>
            </View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventStrip}>
            {score.tableTennisEvents?.slice(-10).reverse().map((ev, i) => {
              const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
              return (
                <TouchableOpacity key={i} style={styles.eventBox} onPress={() => ev.id && setMediaId(ev.id)}>
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventIcon}>{cfg.icon}</Text>
                    <Text style={styles.eventTime}>{ev.eventTimeSeconds != null ? `${Math.floor(ev.eventTimeSeconds / 60)}'` : "—"} G{ev.gameNumber}</Text>
                    {ev.id && <Icon name="camera" size={12} color="#0ea5e9" />}
                  </View>
                  <Text style={styles.eventScorer} numberOfLines={1}>{ev.playerName || ev.teamName || cfg.label}</Text>
                  {ev.scoreSnapshot && <Text style={styles.eventSnapshot}>({ev.scoreSnapshot})</Text>}
                </TouchableOpacity>
              );
            })}
            {(!score.tableTennisEvents || score.tableTennisEvents.length === 0) && (
              <Text style={styles.emptyEventsText}>No recent events</Text>
            )}
          </ScrollView>

          {/* Action Pad */}
          {!activeModal && isAdminRef.current && (
            <View style={[styles.actionPad, waiting && styles.disabledPad]}>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => { setActiveModal("score"); setWizStep(1); }}>
                <Text style={UI_CLASSES.primaryBtnText}>🏓 Record Point</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => { setActiveModal("fault"); setWizStep(1); }}>
                <Text style={UI_CLASSES.primaryBtnText}>⚠️ Record Fault</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.whiteBtn} onPress={() => setActiveModal("endGame")}>
                <Text style={styles.whiteBtnText}>🔔 End Game</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.whiteBtn} onPress={() => send({ undo: true })}>
                <Text style={styles.whiteBtnText}>UNDO LAST EVENT</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Wizards */}
          {activeModal === "score" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Point" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selEvent}
                  onValueChange={(val) => { setSelEvent(val); setWizStep(2); }}
                  items={SCORE_TYPES.map(t => ({id: t.key, name: `${t.emoji} ${t.label}`}))}
                  placeholder="Select Shot Type"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selTeam}
                    onValueChange={(val) => { setSelTeam(val); setWizStep(3); }}
                    items={[{id: team1Id, name: team1Name}, {id: team2Id, name: team2Name}]}
                    placeholder="Team that scored"
                  />
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(1)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
              {wizStep === 3 && (
                <>
                  <CustomPicker
                    value={selPlayer}
                    onValueChange={(val) => setSelPlayer(val)}
                    items={activePlayers().map(p => ({id: p.id ?? p.playerId, name: p.name ?? p.playerName}))}
                    placeholder="Select Player (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => submitEvent(false)}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM POINT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.skipBtn} onPress={() => submitEvent(true)}>
                    <Text style={styles.skipBtnText}>Skip Player</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {activeModal === "fault" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Fault (Opponent gets point)" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selEvent}
                  onValueChange={(val) => { setSelEvent(val); setWizStep(2); }}
                  items={FAULT_TYPES.map(t => ({id: t.key, name: `${t.emoji} ${t.label}`}))}
                  placeholder="Select Fault Type"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selTeam}
                    onValueChange={(val) => { setSelTeam(val); setWizStep(3); }}
                    items={[{id: team1Id, name: team1Name}, {id: team2Id, name: team2Name}]}
                    placeholder="Team that faulted"
                  />
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(1)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
              {wizStep === 3 && (
                <>
                  <CustomPicker
                    value={selPlayer}
                    onValueChange={(val) => setSelPlayer(val)}
                    items={activePlayers().map(p => ({id: p.id ?? p.playerId, name: p.name ?? p.playerName}))}
                    placeholder="Select Player (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => submitEvent(false)}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM FAULT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.skipBtn} onPress={() => submitEvent(true)}>
                    <Text style={styles.skipBtnText}>Skip Player</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {activeModal === "endGame" && (
            <View style={styles.wizardCard}>
              <WizardHeader title={`End ${gameLabel}?`} onClose={closeModal} />
              <Text style={styles.wizardSubtitle}>Current: {score.team1Points} – {score.team2Points}</Text>
              <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => { send({ eventType: "END_GAME" }); closeModal(); }}>
                <Text style={UI_CLASSES.confirmBtnText}>CONFIRM END GAME</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.backBtn} onPress={closeModal}>
                <Text style={UI_CLASSES.backBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </PanelWrapper>
  );

  const renderSummary = () => (
    <PanelWrapper>
      <PanelHeading title="Match Summary" />
      <View style={styles.summaryTable}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, {color: '#3b82f6'}]}>{team1Name}</Text>
          <Text style={[styles.th, {color: '#64748b'}]}>Stat</Text>
          <Text style={[styles.th, {color: '#f43f5e'}]}>{team2Name}</Text>
        </View>
        {[
          { label: "Games Won", t1: score.team1Games, t2: score.team2Games },
          { label: "Current Points", t1: score.team1Points, t2: score.team2Points },
        ].map((row, i) => (
          <View key={i} style={styles.tableRow}>
            <Text style={styles.tdValue}>{row.t1}</Text>
            <Text style={styles.tdLabel}>{row.label}</Text>
            <Text style={styles.tdValue}>{row.t2}</Text>
          </View>
        ))}
      </View>
    </PanelWrapper>
  );

  const renderEvents = () => (
    <PanelWrapper>
      <PanelHeading title="Event Timeline" />
      <ScrollView style={styles.eventsList}>
        {score.tableTennisEvents?.slice().reverse().map((ev, i) => {
          const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
          return (
            <View key={i} style={styles.eventItemLarge}>
              <View style={styles.eventLeft}>
                <Text style={styles.eventIconLarge}>{cfg.icon}</Text>
                <View style={styles.eventLine} />
              </View>
              <View style={styles.eventRight}>
                <View style={styles.eventItemHeader}>
                  <Text style={styles.eventItemTitle}>{cfg.label}</Text>
                  <Text style={styles.eventItemTime}>{ev.eventTimeSeconds != null ? Math.floor(ev.eventTimeSeconds / 60) : "—"}' G{ev.gameNumber}</Text>
                </View>
                <Text style={styles.eventItemDesc}>
                  {ev.playerName ? `Player: ${ev.playerName} ` : ""}
                  {ev.teamName ? `(${ev.teamName})` : ""}
                  {ev.scoreSnapshot ? `  ${ev.scoreSnapshot}` : ""}
                </Text>
                {ev.id && (
                  <TouchableOpacity style={styles.mediaBtn} onPress={() => setMediaId(ev.id)}>
                    <Icon name="camera" size={14} color="#dc2626" />
                    <Text style={styles.mediaBtnText}>View Media</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
        {(!score.tableTennisEvents || score.tableTennisEvents.length === 0) && (
          <Text style={styles.emptyText}>No events recorded yet.</Text>
        )}
      </ScrollView>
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
          <Text style={styles.infoLabel}>Current Game</Text>
          <Text style={styles.infoValue}>{gameLabel}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Games to Win</Text>
          <Text style={styles.infoValue}>{gtw}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Points Per Game</Text>
          <Text style={styles.infoValue}>{score.pointsPerGame}</Text>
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
        {["Scoring", "Summary", "Events", "Info"].map((item) => (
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
        {activeTab === "Summary" && renderSummary()}
        {activeTab === "Events" && renderEvents()}
        {activeTab === "Info" && renderInfo()}
      </ScrollView>

      {mediaId && (
        <Media
          ballId={mediaId}
          matchId={matchId}
          onClose={() => setMediaId(null)}
        />
      )}

      {showFav && (
        <FavouritePlayerModal
          matchId={matchId}
          onClose={() => setShowFav(false)}
          visible={showFav}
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
  tabBtnActive: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  tabBtnText: { color: '#4b5563', fontWeight: '600' },
  tabBtnTextActive: { color: 'white' },
  scrollContent: { flex: 1 },

  completedContainer: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fef3c7', borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 16 },
  trophyIcon: { marginBottom: 8 },
  completedTitle: { fontSize: 24, fontWeight: '900', color: '#dc2626', marginBottom: 16 },
  finalScoreRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 20 },
  finalTeamBox: { alignItems: 'center', gap: 4 },
  finalTeamName: { fontSize: 14, fontWeight: 'bold' },
  finalGamesScore: { fontSize: 32, fontWeight: '900', color: '#111827' },
  winnerBadge: { backgroundColor: '#facc15', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 99, marginBottom: 20 },
  winnerBadgeText: { fontWeight: '900', fontSize: 18, color: '#713f12' },
  timelineBtn: { width: '100%', backgroundColor: '#dc2626', padding: 16, borderRadius: 12, alignItems: 'center' },
  timelineBtnText: { color: 'white', fontWeight: 'bold' },

  timerContainer: { alignItems: 'center', marginBottom: 12 },
  timerText: { fontSize: 16, fontWeight: 'bold', color: '#64748b' },
  scoreboard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  scoreBox: { flex: 1, alignItems: 'center', gap: 4 },
  scoreTeamName: { fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  scoreDisplay: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: '#cbd5e1' },
  scoreText: { fontSize: 32, fontWeight: '900' },
  scoreSeparator: { fontSize: 24, color: '#dc2626', fontWeight: 'bold' },

  infoStrip: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  infoStripText: { fontSize: 14, color: '#4b5563' },
  bold: { fontWeight: 'bold' },

  deuceCard: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 12, padding: 12, marginBottom: 16, alignItems: 'center' },
  deuceText: { color: '#1d4ed8', fontWeight: '900', fontSize: 14 },

  eventStrip: { flexDirection: 'row', marginBottom: 20 },
  eventBox: { width: 120, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 10, marginRight: 8, alignItems: 'center' },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  eventIcon: { fontSize: 18 },
  eventTime: { fontSize: 10, fontWeight: 'bold', color: '#64748b' },
  eventScorer: { fontSize: 11, fontWeight: 'bold', textAlign: 'center' },
  eventSnapshot: { fontSize: 9, color: '#94a3b8' },
  emptyEventsText: { textAlign: 'center', width: '100%', paddingVertical: 20, color: '#94a3b8' },

  actionPad: { backgroundColor: '#dc2626', padding: 12, borderRadius: 16, gap: 12 },
  disabledPad: { opacity: 0.5 },
  whiteBtn: { backgroundColor: 'white', padding: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#fecaca' },
  whiteBtnText: { color: '#dc2626', fontWeight: '900', fontSize: 18 },

  wizardCard: { backgroundColor: '#dc2626', padding: 16, borderRadius: 16, gap: 12 },
  wizardSubtitle: { color: 'white', textAlign: 'center', fontWeight: 'bold', marginBottom: 12 },
  skipBtn: { backgroundColor: '#f3f4f6', padding: 12, borderRadius: 10, alignItems: 'center' },
  skipBtnText: { color: '#4b5563', fontWeight: 'bold' },

  summaryTable: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 16, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#fef2f2' },
  th: { flex: 1, padding: 12, textAlign: 'center', fontWeight: 'bold', fontSize: 14 },
  tableRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  tdValue: { flex: 1, padding: 12, textAlign: 'center', fontWeight: '900', fontSize: 20 },
  tdLabel: { flex: 1, padding: 12, textAlign: 'center', fontSize: 14, color: '#64748b', fontWeight: '600', backgroundColor: '#f9fafb' },

  eventsList: { padding: 8 },
  eventItemLarge: { flexDirection: 'row', marginBottom: 20 },
  eventLeft: { alignItems: 'center', width: 40 },
  eventIconLarge: { fontSize: 24, zIndex: 1, backgroundColor: 'white' },
  eventLine: { position: 'absolute', top: 30, bottom: -20, width: 2, backgroundColor: '#f1f5f9' },
  eventRight: { flex: 1, marginLeft: 8, backgroundColor: '#f8fafc', padding: 12, borderRadius: 16 },
  eventItemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  eventItemTitle: { fontWeight: 'bold', fontSize: 16, color: '#dc2626' },
  eventItemTime: { fontSize: 12, color: '#94a3b8' },
  eventItemDesc: { fontSize: 14, color: '#475569' },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  mediaBtnText: { color: '#dc2626', fontSize: 12, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', padding: 40, color: '#94a3b8' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  infoLabel: { fontWeight: 'bold', color: '#64748b' },
  infoValue: { fontWeight: '900' },

  pickerWrapper: { marginBottom: 12 },
  pickerText: { color: '#dc2626', fontSize: 18, fontWeight: 'bold' },
  pickerPlaceholder: { color: '#dc2626', fontSize: 18 },
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  pickerModalContent: { backgroundColor: 'white', borderRadius: 20, padding: 20, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pickerModalTitle: { fontSize: 20, fontWeight: 'bold' },
  pickerOption: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerOptionText: { fontSize: 16, color: '#334155' },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },
});
