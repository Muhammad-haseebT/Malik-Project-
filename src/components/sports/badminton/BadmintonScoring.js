import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator, Alert } from "react-native";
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

// ─── EVENT CONFIG ─────────────────────────────────────────────────
const EV = {
  POINT: { icon: "🏸", label: "Point" },
  SMASH: { icon: "💥", label: "Smash" },
  SERVICE_ACE: { icon: "🎯", label: "Service Ace" },
  NET_FAULT: { icon: "🔴", label: "Net Fault" },
  FOOT_FAULT: { icon: "🟠", label: "Foot Fault" },
  OUT: { icon: "⚡", label: "Out" },
  SUBSTITUTION: { icon: "↔", label: "Substitution" },
  END_GAME: { icon: "🔔", label: "Game End" },
};

const SCORE_TYPES = [
  { key: "POINT", emoji: "🏸", label: "Rally Point", desc: "Team wins rally" },
  { key: "SMASH", emoji: "💥", label: "Smash", desc: "Winner via smash" },
  { key: "SERVICE_ACE", emoji: "🎯", label: "Service Ace", desc: "Direct ace" },
];

const FAULT_TYPES = [
  { key: "NET_FAULT", emoji: "🔴", label: "Net Fault", desc: "Opponent gets point" },
  { key: "FOOT_FAULT", emoji: "🟠", label: "Foot Fault", desc: "Serve fault" },
  { key: "OUT", emoji: "⚡", label: "Shuttle Out", desc: "Opponent gets point" },
];

// ─── TIMER HOOK ───────────────────────────────────────────────────────
function useGameTimer(gameStartTime, status) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!gameStartTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () =>
      setElapsed(Math.floor((Date.now() - gameStartTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [gameStartTime, status]);

  return {
    mins: String(Math.floor(elapsed / 60)).padStart(2, "0"),
    secs: String(elapsed % 60).padStart(2, "0"),
  };
}

// Custom Picker (Reusing from Cricket)
function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(item => String(item.id ?? item.playerId) === String(value));

  return (
    <View style={styles.pickerWrapper}>
      <TouchableOpacity 
        style={UI_CLASSES.selectCls} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? (selectedItem.name ?? selectedItem.playerName) : placeholder}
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
                  key={item.id ?? item.playerId}
                  style={styles.pickerOption}
                  onPress={() => {
                    onValueChange(item.id ?? item.playerId);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    String(value) === String(item.id ?? item.playerId) && styles.pickerOptionTextSelected
                  ]}>
                    {item.name ?? item.playerName}
                  </Text>
                  {String(value) === String(item.id ?? item.playerId) && (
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

export default function BadmintonScoring({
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
    gamesToWin: 2,
    pointsPerGame: 21,
    maxPoints: 30,
    pointsToWin: 21,
    gameStartTime: null,
    badmintonEvents: [],
    comment: "",
  });

  const [team1P, setTeam1P] = useState([]);
  const [team2P, setTeam2P] = useState([]);

  // wizard state
  const [activeModal, setActiveModal] = useState(null);
  const [wizStep, setWizStep] = useState(1); 
  const [selEventType, setSelEventType] = useState(null);
  const [selTeamId, setSelTeamId] = useState(null);
  const [selPlayerId, setSelPlayerId] = useState(null);
  const [selOutId, setSelOutId] = useState(null);
  const [selInId, setSelInId] = useState(null);
  const [subStep, setSubStep] = useState(1);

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
    setSubStep(1);
    setSelEventType(null);
    setSelTeamId(null);
    setSelPlayerId(null);
    setSelOutId(null);
    setSelInId(null);
  };

  const submitScore = (skipPlayer = false) => {
    if (!selEventType || !selTeamId) return;
    const p = { eventType: selEventType, teamId: selTeamId };
    if (selPlayerId && !skipPlayer) p.playerId = selPlayerId;
    send(p);
    closeModal();
  };

  const submitSub = () => {
    if (!selTeamId || !selOutId || !selInId) return;
    send({
      eventType: "SUBSTITUTION",
      teamId: selTeamId,
      outPlayerId: selOutId,
      inPlayerId: selInId,
    });
    closeModal();
  };

  const submitEndGame = () => {
    send({ eventType: "END_GAME" });
    closeModal();
  };

  const activePlayers = () => (selTeamId === team1Id ? team1P : team2P);

  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const isCompleted = score.status === "COMPLETED";
  const gtw = Number(score.gamesToWin) || 2;
  const maxGames = gtw * 2 - 1; 
  const totalGames = (Number(score.team1Games) || 0) + (Number(score.team2Games) || 0);
  const isDecider = totalGames === maxGames - 1;
  const gameLabel = isDecider ? "Decider" : `Game ${score.currentGame}`;
  const ptw = score.pointsToWin || 21;

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Live Scoring" />

      {isCompleted ? (
        <View style={styles.completedContainer}>
          <Icon name="award" size={64} color="#eab308" style={styles.trophyIcon} />
          <Text style={styles.completedTitle}>Match Completed!</Text>

          <View style={styles.finalScoreRow}>
            <View style={styles.teamResultBox}>
              <Text style={styles.teamResultName}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Games) || 0} toWin={gtw} color="blue" />
            </View>
            <Text style={styles.finalScoreText}>{score.team1Games} – {score.team2Games}</Text>
            <View style={styles.teamResultBox}>
              <Text style={styles.teamResultName}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Games) || 0} toWin={gtw} color="rose" />
            </View>
          </View>

          <View style={styles.winnerBadge}>
            <Text style={styles.winnerBadgeText}>
              🏆 {(Number(score.team1Games) || 0) > (Number(score.team2Games) || 0) ? team1Name : team2Name} Wins!
            </Text>
          </View>

          <TouchableOpacity
            style={styles.timelineBtn}
            onPress={() => setActiveTab("Events")}
          >
            <Text style={styles.timelineBtnText}>View Full Timeline →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.timerContainer}>
            <Text style={styles.timerText}>{gameLabel} — {timer.mins}:{timer.secs}</Text>
          </View>

          <View style={styles.scoreboard}>
            <View style={styles.scoreTeam}>
              <Text style={[styles.scoreTeamName, {color: '#3b82f6'}]} numberOfLines={1}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Games) || 0} toWin={gtw} color="blue" />
            </View>
            <View style={styles.scoreDisplay}>
              <Text style={styles.scorePointText}>{score.team1Points}</Text>
              <Text style={styles.scoreSeparator}>-</Text>
              <Text style={styles.scorePointText}>{score.team2Points}</Text>
            </View>
            <View style={styles.scoreTeam}>
              <Text style={[styles.scoreTeamName, {color: '#f43f5e'}]} numberOfLines={1}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Games) || 0} toWin={gtw} color="rose" />
            </View>
          </View>

          <View style={styles.infoStrip}>
            <Text style={styles.infoStripText}>
              Games: <Text style={styles.redText}>{score.team1Games}–{score.team2Games}</Text>
            </Text>
            <Text style={styles.infoStripText}>
              Target: <Text style={styles.violetText}>{ptw} pts</Text>
              {score.maxPoints && <Text style={styles.grayText}> (max {score.maxPoints})</Text>}
            </Text>
          </View>

          {score.team1Points >= score.pointsPerGame - 1 &&
            score.team2Points >= score.pointsPerGame - 1 && (
              <View style={styles.deuceBanner}>
                <Text style={styles.deuceText}>
                  ⚔️ DEUCE — Lead by 2 to win (max {score.maxPoints})
                </Text>
              </View>
            )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventStrip}>
            {score.badmintonEvents?.slice(-10).reverse().map((ev, i) => {
              const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
              return (
                <TouchableOpacity
                  key={i}
                  style={styles.eventBox}
                  onPress={() => ev.id && setMediaId(ev.id)}
                >
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventIcon}>{cfg.icon}</Text>
                    <Text style={styles.eventTime}>
                      {ev.eventTimeSeconds != null ? `${Math.floor(ev.eventTimeSeconds / 60)}'` : "—"}
                      {ev.gameNumber ? ` G${ev.gameNumber}` : ""}
                    </Text>
                    {ev.scoreSnapshot && <Text style={styles.eventSnapshot}>({ev.scoreSnapshot})</Text>}
                    {ev.id && <Icon name="camera" size={12} color="#0ea5e9" />}
                  </View>
                  <Text style={styles.eventPlayer} numberOfLines={1}>
                    {ev.playerName || ev.teamName || cfg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {(!score.badmintonEvents || score.badmintonEvents.length === 0) && (
              <Text style={styles.emptyEvents}>No recent events</Text>
            )}
          </ScrollView>

          {/* Action Pad */}
          {!activeModal && isAdminRef.current && (
            <View style={[styles.actionPad, waiting && styles.disabledPad]}>
              <TouchableOpacity
                style={UI_CLASSES.primaryBtn}
                onPress={() => { setActiveModal("score"); setWizStep(1); }}
              >
                <Text style={UI_CLASSES.primaryBtnText}>🏸 Record Point</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={UI_CLASSES.primaryBtn}
                onPress={() => { setActiveModal("fault"); setWizStep(1); }}
              >
                <Text style={UI_CLASSES.primaryBtnText}>⚠️ Record Fault</Text>
              </TouchableOpacity>
              <View style={styles.grid2}>
                <TouchableOpacity style={styles.subBtn} onPress={() => setActiveModal("sub")}>
                  <Text style={styles.subBtnText}>↔ Sub</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.subBtn} onPress={() => setActiveModal("endGame")}>
                  <Text style={styles.subBtnText}>🔔 End Game</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.undoBtn}
                onPress={() => send({ undo: true })}
              >
                <Text style={styles.undoBtnText}>UNDO LAST EVENT</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Wizards */}
          {activeModal === "score" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Point" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selEventType}
                  onValueChange={(val) => { setSelEventType(val); setWizStep(2); }}
                  items={SCORE_TYPES.map(t => ({ id: t.key, name: `${t.emoji} ${t.label}` }))}
                  placeholder="Select Shot Type"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selTeamId}
                    onValueChange={(val) => { setSelTeamId(Number(val)); setWizStep(3); }}
                    items={[
                      { id: team1Id, name: team1Name },
                      { id: team2Id, name: team2Name }
                    ]}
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
                    value={selPlayerId}
                    onValueChange={(val) => setSelPlayerId(Number(val))}
                    items={activePlayers()}
                    placeholder="Select Player (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => submitScore(false)}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM POINT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.skipBtn} onPress={() => submitScore(true)}>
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
              <WizardHeader title="Record Fault" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selEventType}
                  onValueChange={(val) => { setSelEventType(val); setWizStep(2); }}
                  items={FAULT_TYPES.map(t => ({ id: t.key, name: `${t.emoji} ${t.label}` }))}
                  placeholder="Select Fault Type"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selTeamId}
                    onValueChange={(val) => { setSelTeamId(Number(val)); setWizStep(3); }}
                    items={[
                      { id: team1Id, name: team1Name },
                      { id: team2Id, name: team2Name }
                    ]}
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
                    value={selPlayerId}
                    onValueChange={(val) => setSelPlayerId(Number(val))}
                    items={activePlayers()}
                    placeholder="Select Player (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => submitScore(false)}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM FAULT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.skipBtn} onPress={() => submitScore(true)}>
                    <Text style={styles.skipBtnText}>Skip Player</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {activeModal === "sub" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Substitution" onClose={closeModal} />
              {subStep === 1 && (
                <CustomPicker
                  value={selTeamId}
                  onValueChange={(val) => { setSelTeamId(Number(val)); setSubStep(2); }}
                  items={[
                    { id: team1Id, name: team1Name },
                    { id: team2Id, name: team2Name }
                  ]}
                  placeholder="Select Team"
                />
              )}
              {subStep === 2 && (
                <>
                  <CustomPicker
                    value={selOutId}
                    onValueChange={(val) => { setSelOutId(Number(val)); setSubStep(3); }}
                    items={activePlayers()}
                    placeholder="Player OUT"
                  />
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setSubStep(1)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
              {subStep === 3 && (
                <>
                  <CustomPicker
                    value={selInId}
                    onValueChange={(val) => setSelInId(Number(val))}
                    items={activePlayers().filter(p => (p.id ?? p.playerId) !== selOutId)}
                    placeholder="Player IN"
                  />
                  <TouchableOpacity
                    disabled={!selInId}
                    style={[UI_CLASSES.confirmBtn, !selInId && styles.disabledBtn]}
                    onPress={submitSub}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM SUB</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setSubStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {activeModal === "endGame" && (
            <View style={styles.wizardCard}>
              <WizardHeader title={`End ${gameLabel}?`} onClose={closeModal} />
              <Text style={styles.wizardSubText}>
                Current: {score.team1Points} – {score.team2Points}
              </Text>
              <View style={styles.wizardActions}>
                <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={submitEndGame}>
                  <Text style={UI_CLASSES.confirmBtnText}>CONFIRM END GAME</Text>
                </TouchableOpacity>
                <TouchableOpacity style={UI_CLASSES.backBtn} onPress={closeModal}>
                  <Text style={UI_CLASSES.backBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </>
      )}
    </PanelWrapper>
  );

  const renderSummary = () => (
    <PanelWrapper>
      <PanelHeading title="Match Summary" />
      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, {color: '#3b82f6'}]}>{team1Name}</Text>
          <Text style={[styles.th, {color: '#6b7280'}]}>Stat</Text>
          <Text style={[styles.th, {color: '#f43f5e'}]}>{team2Name}</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tdBold}>{score.team1Points}</Text>
          <Text style={styles.tdLabel}>Current Points</Text>
          <Text style={styles.tdBold}>{score.team2Points}</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tdBold}>{score.team1Games}</Text>
          <Text style={styles.tdLabel}>Games Won</Text>
          <Text style={styles.tdBold}>{score.team2Games}</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tdBold}>{score.pointsToWin}</Text>
          <Text style={styles.tdLabel}>Points To Win</Text>
          <Text style={styles.tdBold}>{score.pointsToWin}</Text>
        </View>
      </View>
    </PanelWrapper>
  );

  const renderEvents = () => (
    <PanelWrapper>
      <PanelHeading title="Match Events" />
      <ScrollView style={styles.timelineList}>
        {score.badmintonEvents?.slice().reverse().map((ev, i) => {
          const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
          return (
            <View key={i} style={styles.timelineItem}>
              <View style={styles.timelineLeft}>
                <Text style={styles.timelineIcon}>{cfg.icon}</Text>
                <View style={styles.timelineLine} />
              </View>
              <View style={styles.timelineRight}>
                <View style={styles.timelineHeader}>
                  <Text style={styles.timelineTitle}>{cfg.label}</Text>
                  <Text style={styles.timelineTime}>
                    {ev.eventTimeSeconds != null ? `${Math.floor(ev.eventTimeSeconds / 60)}:${String(ev.eventTimeSeconds % 60).padStart(2, "0")}` : ""}
                  </Text>
                </View>
                <Text style={styles.timelineDesc}>
                  {ev.playerName || ev.teamName} - Game {ev.gameNumber} ({ev.scoreSnapshot})
                </Text>
                {ev.id && (
                  <TouchableOpacity style={styles.mediaLink} onPress={() => setMediaId(ev.id)}>
                    <Icon name="camera" size={14} color="#0ea5e9" />
                    <Text style={styles.mediaLinkText}>View Media</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
        {(!score.badmintonEvents || score.badmintonEvents.length === 0) && (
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
          <View style={[styles.statusBadge, {backgroundColor: isCompleted ? '#fef2f2' : '#f0fdf4'}]}>
            <Text style={[styles.statusText, {color: isCompleted ? '#dc2626' : '#16a34a'}]}>{score.status}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Best Of</Text>
          <Text style={styles.infoValue}>{maxGames} Games</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Points per Game</Text>
          <Text style={styles.infoValue}>{score.pointsPerGame}</Text>
        </View>
      </View>
    </PanelWrapper>
  );

  return (
    <View style={styles.container}>
      {/* Toast */}
      {toast && (
        <View style={[styles.toast, { backgroundColor: toast.type === 'error' ? '#ef4444' : toast.type === 'success' ? '#22c55e' : '#334155' }]}>
          <Text style={styles.toastText}>{toast.msg}</Text>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Match Center</Text>
      </View>

      {/* Tab Bar */}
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

      {/* Media Modal */}
      {mediaId && (
        <Media
          ballId={mediaId}
          matchId={matchId}
          onClose={() => setMediaId(null)}
        />
      )}

      {/* Favourite Player Modal */}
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
  scrollContent: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    height: 64,
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: '600',
    marginLeft: 12,
  },
  toast: {
    position: 'absolute',
    top: 50,
    left: '10%',
    width: '80%',
    zIndex: 1000,
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  toastText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  tabBar: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  tabBtnActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  tabBtnText: { color: '#4b5563', fontWeight: '600', fontSize: 14 },
  tabBtnTextActive: { color: 'white' },
  
  completedContainer: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fef3c7',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  trophyIcon: { marginBottom: 8 },
  completedTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#dc2626',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  finalScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  teamResultBox: { alignItems: 'center', flex: 1 },
  teamResultName: { fontSize: 14, fontWeight: 'bold', color: '#1f2937', marginBottom: 4 },
  finalScoreText: { fontSize: 32, fontWeight: '900', color: '#1f2937' },
  winnerBadge: {
    backgroundColor: '#facc15',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 99,
    marginBottom: 16,
  },
  winnerBadgeText: { fontWeight: '900', fontSize: 18, color: '#713f12' },
  timelineBtn: {
    width: '100%',
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  timelineBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

  timerContainer: { alignItems: 'center', marginBottom: 12 },
  timerText: { fontSize: 18, fontWeight: 'bold', color: '#6b7280' },
  scoreboard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  scoreTeam: { flex: 1, alignItems: 'center', gap: 4 },
  scoreTeamName: { fontSize: 16, fontWeight: 'bold' },
  scoreDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  scorePointText: { fontSize: 40, fontWeight: '900', color: '#1f2937' },
  scoreSeparator: { fontSize: 24, color: '#dc2626', fontWeight: 'bold' },

  infoStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
  },
  infoStripText: { fontSize: 14, fontWeight: '600', color: '#4b5563' },
  redText: { color: '#dc2626' },
  violetText: { color: '#7c3aed' },
  grayText: { color: '#9ca3af' },

  deuceBanner: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  deuceText: { color: '#7c3aed', fontWeight: '900', fontSize: 12 },

  eventStrip: { flexDirection: 'row', marginBottom: 20 },
  eventBox: {
    width: 110,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 10,
    marginRight: 8,
    alignItems: 'center',
  },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  eventIcon: { fontSize: 18 },
  eventTime: { fontSize: 10, fontWeight: 'bold', color: '#6b7280' },
  eventSnapshot: { fontSize: 9, color: '#9ca3af' },
  eventPlayer: { fontSize: 11, fontWeight: 'bold', color: '#374151', textAlign: 'center' },
  emptyEvents: { color: '#9ca3af', paddingVertical: 20, textAlign: 'center', width: '100%' },

  actionPad: { backgroundColor: '#dc2626', padding: 12, borderRadius: 16, gap: 12 },
  grid2: { flexDirection: 'row', gap: 12 },
  subBtn: {
    flex: 1,
    backgroundColor: 'white',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  subBtnText: { color: '#dc2626', fontSize: 18, fontWeight: '900' },
  undoBtn: {
    width: '100%',
    backgroundColor: 'white',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  undoBtnText: { color: '#dc2626', fontSize: 18, fontWeight: '900' },
  disabledPad: { opacity: 0.5 },

  wizardCard: { backgroundColor: '#dc2626', padding: 16, borderRadius: 16, gap: 12 },
  wizardSubText: { color: 'white', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  wizardActions: { gap: 12 },
  skipBtn: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  skipBtnText: { color: '#4b5563', fontWeight: 'bold' },
  disabledBtn: { opacity: 0.5 },

  table: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#fef2f2', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  th: { flex: 1, padding: 12, textAlign: 'center', fontWeight: 'bold', fontSize: 14 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  tdBold: { flex: 1, padding: 12, textAlign: 'center', fontWeight: '900', fontSize: 18, color: '#111827' },
  tdLabel: { flex: 1, padding: 12, textAlign: 'center', fontSize: 14, color: '#6b7280', fontWeight: '600' },

  timelineList: { padding: 8 },
  timelineItem: { flexDirection: 'row', marginBottom: 20 },
  timelineLeft: { alignItems: 'center', width: 40 },
  timelineIcon: { fontSize: 24, zIndex: 1, backgroundColor: 'white' },
  timelineLine: { position: 'absolute', top: 30, bottom: -20, width: 2, backgroundColor: '#e5e7eb' },
  timelineRight: { flex: 1, marginLeft: 8, backgroundColor: '#f9fafb', padding: 12, borderRadius: 12 },
  timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  timelineTitle: { fontWeight: 'bold', fontSize: 16, color: '#1f2937' },
  timelineTime: { fontSize: 12, color: '#9ca3af' },
  timelineDesc: { fontSize: 13, color: '#4b5563' },
  mediaLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  mediaLinkText: { color: '#0ea5e9', fontSize: 12, fontWeight: '600' },
  emptyText: { textAlign: 'center', padding: 40, color: '#9ca3af' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoLabel: { fontSize: 14, fontWeight: 'bold', color: '#6b7280' },
  infoValue: { fontSize: 16, fontWeight: '900', color: '#1f2937' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },

  pickerWrapper: { marginBottom: 12 },
  pickerText: { color: '#dc2626', fontSize: 18, fontWeight: 'bold' },
  pickerPlaceholder: { color: '#dc2626', fontSize: 18 },
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  pickerModalContent: { backgroundColor: 'white', borderRadius: 16, padding: 20, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pickerModalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1f2937' },
  pickerOption: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerOptionText: { fontSize: 16, color: '#374151' },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },
});
