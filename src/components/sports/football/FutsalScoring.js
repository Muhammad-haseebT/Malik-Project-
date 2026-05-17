import React, { useEffect, useState, useRef, useCallback } from "react";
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
  UI_CLASSES,
} from "../common/ScoringUI";

const FOUL_LIMIT = 5;

const EVENT_CONFIG = {
  GOAL: { icon: "⚽", label: "Goal" },
  OWN_GOAL: { icon: "🥅", label: "Own Goal" },
  FOUL: { icon: "⚠️", label: "Foul" },
  YELLOW_CARD: { icon: "🟨", label: "Yellow Card" },
  RED_CARD: { icon: "🟥", label: "Red Card" },
  SUBSTITUTION: { icon: "🔄", label: "Substitution" },
  END_HALF: { icon: "🔔", label: "End Half" },
  EXTRA_TIME: { icon: "⏱", label: "Extra Time" },
  TIMEOUT: { icon: "⏸", label: "Timeout" },
};

function useMatchTimer(halfStartTime, halfDurationMinutes, status) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!halfStartTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () =>
      setElapsed(Math.floor((Date.now() - halfStartTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [halfStartTime, status]);

  const totalSec = (halfDurationMinutes || 25) * 60;
  return {
    mins: String(Math.floor(elapsed / 60)).padStart(2, "0"),
    secs: String(elapsed % 60).padStart(2, "0"),
    elapsed,
    totalSec,
  };
}

// Custom Picker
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

export default function FutsalScoring({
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
    team1Score: 0,
    team2Score: 0,
    team1Fouls: 0,
    team2Fouls: 0,
    team1YellowCards: 0,
    team2YellowCards: 0,
    team1RedCards: 0,
    team2RedCards: 0,
    currentHalf: 1,
    status: "LIVE",
    inExtraTime: false,
    halfStartTime: null,
    halfDurationMinutes: 25,
    futsalEvents: [],
    comment: "",
  });

  const [team1Players, setTeam1Players] = useState([]);
  const [team2Players, setTeam2Players] = useState([]);
  const [team1Active, setTeam1Active] = useState([]);
  const [team2Active, setTeam2Active] = useState([]);
  const [activeModal, setActiveModal] = useState(null);

  // wizard state
  const [wizStep, setWizStep] = useState(1);
  const [selTeamId, setSelTeamId] = useState(null);
  const [selGoalType, setSelGoalType] = useState(null);
  const [selPlayerId, setSelPlayerId] = useState(null);
  const [selAssistId, setSelAssistId] = useState(null);
  const [selCardType, setSelCardType] = useState(null);
  const [subStep, setSubStep] = useState(1);
  const [selOutId, setSelOutId] = useState(null);
  const [selInId, setSelInId] = useState(null);

  const [activeTab, setActiveTab] = useState("Scoring");
  const [waiting, setWaiting] = useState(false);
  const [mediaId, setMediaId] = useState(null);
  const [showFav, setShowFav] = useState(false);

  const timer = useMatchTimer(
    score.halfStartTime,
    score.halfDurationMinutes,
    score.status
  );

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
      const [p1, p2] = await Promise.all([
        getPlayersByTeamId(team1Id),
        getPlayersByTeamId(team2Id),
      ]);
      setTeam1Players(p1 || []);
      setTeam2Players(p2 || []);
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

    ws.onopen = () => (socketRef.current = ws);
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      setScore((prev) => ({ ...prev, ...d }));
      setWaiting(false);
      if (d.team1OnField?.length) setTeam1Active(d.team1OnField);
      if (d.team2OnField?.length) setTeam2Active(d.team2OnField);
      if (d.status === "COMPLETED") {
        setTimeout(() => setShowFav(true), 1000);
      }
    };
    ws.onerror = () => Alert.alert("WebSocket Error");
    ws.onclose = () => (socketRef.current = null);

    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (payload) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      Alert.alert("Not connected");
      return;
    }
    setWaiting(true);
    socketRef.current.send(JSON.stringify({ matchId, ...payload }));
  };

  const closeModal = () => {
    setActiveModal(null);
    setWizStep(1);
    setSubStep(1);
    setSelTeamId(null);
    setSelGoalType(null);
    setSelPlayerId(null);
    setSelAssistId(null);
    setSelCardType(null);
    setSelOutId(null);
    setSelInId(null);
  };

  const activePlayers = () => (selTeamId === team1Id ? team1Players : team2Players);
  const opposingPlayers = () => (selTeamId === team1Id ? team2Players : team1Players);
  const onFieldPlayers = () => (selTeamId === team1Id ? team1Active : team2Active);
  const benchPlayers = () => {
    const onField = selTeamId === team1Id ? team1Active : team2Active;
    const all = selTeamId === team1Id ? team1Players : team2Players;
    const onFieldIds = new Set(onField.map((p) => p.id));
    return all.filter((p) => !onFieldIds.has(p.id));
  };

  const submitGoal = () => {
    if (!selTeamId || !selGoalType || !selPlayerId) return;
    send({
      eventType: selGoalType === "OWN_GOAL" ? "OWN_GOAL" : "GOAL",
      goalType: selGoalType,
      teamId: selTeamId,
      playerId: selPlayerId,
      assistPlayerId: selAssistId || null,
    });
    closeModal();
  };

  const submitFoul = () => {
    if (!selTeamId || !selPlayerId) return;
    const evType = selCardType === "YELLOW" ? "YELLOW_CARD" : selCardType === "RED" ? "RED_CARD" : "FOUL";
    send({
      eventType: evType,
      cardType: selCardType,
      teamId: selTeamId,
      playerId: selPlayerId,
    });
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

  const isCompleted = score.status === "COMPLETED";

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Live Scoring" />

      {isCompleted ? (
        <View style={styles.completedCard}>
          <Icon name="award" size={64} color="#eab308" />
          <Text style={styles.completedTitle}>Match Completed!</Text>
          <Text style={styles.completedScore}>{score.team1Score} – {score.team2Score}</Text>
          <View style={styles.completedTeams}>
            <Text style={styles.teamNameBlue}>{team1Name}</Text>
            <Text style={styles.vsTextSmall}> vs </Text>
            <Text style={styles.teamNameRed}>{team2Name}</Text>
          </View>
          <View style={styles.winnerBadge}>
            <Text style={styles.winnerBadgeText}>
              🏆 {score.team1Score > score.team2Score ? team1Name : score.team2Score > score.team1Score ? team2Name : "Match Drawn"} Wins!
            </Text>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.timerBox}>
            <Text style={styles.timerLabel}>
              {score.currentHalf === 1 ? "1st Half" : score.currentHalf === 2 ? "2nd Half" : "Extra Time"}
            </Text>
            <Text style={styles.timerValue}>{timer.mins}:{timer.secs}</Text>
          </View>

          <View style={styles.scoreboard}>
            <View style={styles.scoreCol}>
              <Text style={styles.teamNameBlue} numberOfLines={1}>{team1Name}</Text>
              <Text style={styles.teamScoreBlue}>{score.team1Score}</Text>
            </View>
            <View style={styles.vsCol}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            <View style={styles.scoreCol}>
              <Text style={styles.teamNameRed} numberOfLines={1}>{team2Name}</Text>
              <Text style={styles.teamScoreRed}>{score.team2Score}</Text>
            </View>
          </View>

          <View style={styles.statsStrip}>
            <View style={styles.statsCol}>
              <Text style={styles.statsLabel}>Fouls: {score.team1Fouls}</Text>
              <Text style={styles.statsSub}>🟨 {score.team1YellowCards} 🟥 {score.team1RedCards}</Text>
            </View>
            <View style={styles.statsCol}>
              <Text style={styles.statsLabel}>Fouls: {score.team2Fouls}</Text>
              <Text style={styles.statsSub}>🟨 {score.team2YellowCards} 🟥 {score.team2RedCards}</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventStrip}>
            {score.futsalEvents?.slice(-10).reverse().map((ev, i) => {
              const cfg = EVENT_CONFIG[ev.eventType] || { icon: "📌", label: ev.eventType };
              return (
                <TouchableOpacity key={i} style={styles.eventBox} onPress={() => ev.id && setMediaId(ev.id)}>
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventIcon}>{cfg.icon}</Text>
                    <Text style={styles.eventTime}>{Math.floor(ev.eventTimeSeconds / 60)}'</Text>
                    {ev.id && <Icon name="camera" size={12} color="#0ea5e9" />}
                  </View>
                  <Text style={styles.eventPlayer} numberOfLines={1}>
                    {ev.playerName || ev.teamName || cfg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {!activeModal && isAdminRef.current && (
            <View style={[styles.actionPanel, waiting && styles.disabled]}>
              {score.status === "HALF_TIME" ? (
                <TouchableOpacity 
                  style={[UI_CLASSES.confirmBtn, { backgroundColor: '#10b981' }]} 
                  onPress={() => send({ eventType: "START_SECOND_HALF" })}
                >
                  <Text style={UI_CLASSES.confirmBtnText}>🔔 Start 2nd Half</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => { setActiveModal("goal"); setWizStep(1); }}>
                    <Text style={UI_CLASSES.primaryBtnText}>⚽ Record Goal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => { setActiveModal("foul"); setWizStep(1); }}>
                    <Text style={UI_CLASSES.primaryBtnText}>⚠️ Record Foul</Text>
                  </TouchableOpacity>
                  <View style={styles.grid2}>
                    <TouchableOpacity style={styles.subBtn} onPress={() => { setActiveModal("sub"); setSubStep(1); }}>
                      <Text style={styles.subBtnText}>🔄 Sub</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.subBtn} onPress={() => setActiveModal("timeout")}>
                      <Text style={styles.subBtnText}>⏸ Timeout</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.grid2}>
                    <TouchableOpacity style={styles.subBtn} onPress={() => setActiveModal("endHalf")}>
                      <Text style={styles.subBtnText}>⏱ End Half</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.subBtn} onPress={() => send({ undo: true })}>
                      <Text style={styles.subBtnText}>↩ Undo</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          )}

          {activeModal === "goal" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Goal" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selTeamId}
                  onValueChange={(val) => { setSelTeamId(Number(val)); setWizStep(2); }}
                  items={[
                    { id: team1Id, name: team1Name },
                    { id: team2Id, name: team2Name }
                  ]}
                  placeholder="Which team scored?"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selGoalType}
                    onValueChange={(val) => { setSelGoalType(val); setWizStep(3); }}
                    items={[
                      { id: "NORMAL", name: "⚽ Normal Goal" },
                      { id: "PENALTY", name: "🎯 Penalty" },
                      { id: "FREE_KICK", name: "⚡ Free Kick" },
                      { id: "OWN_GOAL", name: "🥅 Own Goal" }
                    ]}
                    placeholder="Goal Type"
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
                    onValueChange={(val) => { setSelPlayerId(Number(val)); if(selGoalType === 'NORMAL') setWizStep(4); }}
                    items={selGoalType === "OWN_GOAL" ? opposingPlayers() : onFieldPlayers()}
                    placeholder="Who scored?"
                  />
                  {selGoalType !== "NORMAL" && (
                    <TouchableOpacity 
                      disabled={!selPlayerId}
                      style={[UI_CLASSES.confirmBtn, !selPlayerId && styles.disabledBtn]} 
                      onPress={submitGoal}
                    >
                      <Text style={UI_CLASSES.confirmBtnText}>CONFIRM GOAL</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
              {wizStep === 4 && (
                <>
                  <CustomPicker
                    value={selAssistId}
                    onValueChange={(val) => setSelAssistId(Number(val))}
                    items={onFieldPlayers().filter(p => (p.id ?? p.playerId) !== selPlayerId)}
                    placeholder="Assist (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={submitGoal}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM GOAL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(3)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {activeModal === "foul" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Foul" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selTeamId}
                  onValueChange={(val) => { setSelTeamId(Number(val)); setWizStep(2); }}
                  items={[
                    { id: team1Id, name: team1Name },
                    { id: team2Id, name: team2Name }
                  ]}
                  placeholder="Which team?"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selCardType}
                    onValueChange={(val) => { setSelCardType(val); setWizStep(3); }}
                    items={[
                      { id: "FOUL", name: "⚠️ Foul (No Card)" },
                      { id: "YELLOW", name: "🟨 Yellow Card" },
                      { id: "RED", name: "🟥 Red Card" }
                    ]}
                    placeholder="Card Type"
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
                    items={onFieldPlayers()}
                    placeholder="Select Player"
                  />
                  <TouchableOpacity 
                    disabled={!selPlayerId}
                    style={[UI_CLASSES.confirmBtn, !selPlayerId && styles.disabledBtn]} 
                    onPress={submitFoul}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM FOUL</Text>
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
                    items={onFieldPlayers()}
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
                    items={benchPlayers()}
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

          {activeModal === "timeout" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Timeout" onClose={closeModal} />
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => { send({ eventType: 'TIMEOUT', teamId: team1Id }); closeModal(); }}>
                <Text style={UI_CLASSES.primaryBtnText}>{team1Name} Timeout</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[UI_CLASSES.primaryBtn, { marginTop: 10 }]} onPress={() => { send({ eventType: 'TIMEOUT', teamId: team2Id }); closeModal(); }}>
                <Text style={UI_CLASSES.primaryBtnText}>{team2Name} Timeout</Text>
              </TouchableOpacity>
            </View>
          )}

          {activeModal === "endHalf" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="End Match / Half" onClose={closeModal} />
              <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => { send({ eventType: 'END_HALF' }); closeModal(); }}>
                <Text style={UI_CLASSES.confirmBtnText}>CONFIRM END</Text>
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

  const renderEvents = () => (
    <PanelWrapper>
      <PanelHeading title="Timeline" />
      <ScrollView>
        {score.futsalEvents?.slice().reverse().map((ev, i) => {
          const cfg = EVENT_CONFIG[ev.eventType] || { icon: "📌", label: ev.eventType };
          return (
            <TouchableOpacity key={i} style={styles.eventRow} onPress={() => ev.id && setMediaId(ev.id)}>
              <View style={styles.eventInfo}>
                <Text style={styles.eventRowTitle}>{cfg.icon} {cfg.label}</Text>
                <Text style={styles.eventRowPlayer}>{ev.playerName || ev.teamName}</Text>
              </View>
              <View style={styles.eventRowMeta}>
                <Text style={styles.eventRowTime}>{Math.floor(ev.eventTimeSeconds / 60)}'</Text>
                {ev.id && <Icon name="camera" size={14} color="#0ea5e9" />}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </PanelWrapper>
  );

  return (
    <View style={styles.container}>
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
        {activeTab === "Events" && renderEvents()}
        {activeTab === "Info" && (
          <PanelWrapper>
            <PanelHeading title="Match Info" />
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Match ID</Text><Text style={styles.infoValue}>#{matchId}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Status</Text><Text style={styles.infoValue}>{score.status}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Half Duration</Text><Text style={styles.infoValue}>{score.halfDurationMinutes}m</Text></View>
          </PanelWrapper>
        )}
        {activeTab === "Summary" && (
          <PanelWrapper>
            <PanelHeading title="Summary" />
            <View style={styles.summaryBox}>
               <View style={styles.summaryCol}>
                  <Text style={styles.summaryTeam}>{team1Name}</Text>
                  <Text style={styles.summaryScore}>{score.team1Score}</Text>
               </View>
               <View style={styles.summaryCol}>
                  <Text style={styles.summaryTeam}>{team2Name}</Text>
                  <Text style={styles.summaryScore}>{score.team2Score}</Text>
               </View>
            </View>
          </PanelWrapper>
        )}
      </ScrollView>

      {mediaId && (
        <Media ballId={mediaId} matchId={matchId} onClose={() => setMediaId(null)} />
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
  container: { flex: 1, backgroundColor: "white" },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    height: 64,
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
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
  tabBtnText: {
    color: '#4b5563',
    fontWeight: 'bold',
  },
  tabBtnTextActive: {
    color: 'white',
  },
  scrollContent: { flex: 1 },
  
  // Completed Match
  completedCard: { alignItems: 'center', backgroundColor: '#fefce8', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#fef08a' },
  completedTitle: { fontSize: 24, fontWeight: 'bold', color: '#dc2626', marginVertical: 12 },
  completedScore: { fontSize: 48, fontWeight: '900', color: '#1f2937' },
  completedTeams: { flexDirection: 'row', marginBottom: 16 },
  teamNameBlue: { color: '#2563eb', fontWeight: 'bold' },
  teamNameRed: { color: '#dc2626', fontWeight: 'bold' },
  vsTextSmall: { color: '#6b7280' },
  winnerBadge: { backgroundColor: '#facc15', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  winnerBadgeText: { fontWeight: 'bold', color: '#713f12' },

  // Timer & Score
  timerBox: { alignItems: 'center', marginBottom: 16 },
  timerLabel: { fontSize: 14, color: '#6b7280', fontWeight: 'bold' },
  timerValue: { fontSize: 20, fontWeight: 'bold', color: '#1f2937' },
  scoreboard: { flexDirection: 'row', backgroundColor: '#f9fafb', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  scoreCol: { flex: 1, alignItems: 'center' },
  vsCol: { paddingHorizontal: 20 },
  vsText: { fontSize: 24, fontWeight: '900', color: '#9ca3af' },
  teamScoreBlue: { fontSize: 48, fontWeight: '900', color: '#2563eb' },
  teamScoreRed: { fontSize: 48, fontWeight: '900', color: '#dc2626' },

  // Stats
  statsStrip: { flexDirection: 'row', marginTop: 12, gap: 12 },
  statsCol: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  statsLabel: { fontSize: 14, fontWeight: 'bold', color: '#4b5563' },
  statsSub: { fontSize: 12, color: '#6b7280', marginTop: 4 },

  // Events Strip
  eventStrip: { flexDirection: 'row', marginTop: 16, paddingBottom: 8 },
  eventBox: { backgroundColor: 'white', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e5e7eb', marginRight: 12, minWidth: 100 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  eventIcon: { fontSize: 18 },
  eventTime: { fontSize: 12, fontWeight: 'bold', color: '#6b7280' },
  eventPlayer: { fontSize: 12, fontWeight: 'bold', color: '#1f2937' },

  // Action Panel
  actionPanel: { backgroundColor: '#dc2626', borderRadius: 16, padding: 16, gap: 12, marginTop: 16 },
  disabled: { opacity: 0.5 },
  grid2: { flexDirection: 'row', gap: 12 },
  subBtn: { flex: 1, backgroundColor: 'white', padding: 12, borderRadius: 8, alignItems: 'center' },
  subBtnText: { color: '#dc2626', fontWeight: 'bold' },

  // Wizards
  wizardCard: { backgroundColor: '#dc2626', borderRadius: 16, padding: 16, gap: 12, marginTop: 16 },
  pickerWrapper: { marginBottom: 12 },
  pickerButton: { backgroundColor: 'white', borderRadius: 8, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerText: { color: '#1f2937', fontWeight: '600' },
  pickerPlaceholder: { color: '#9ca3af' },
  
  // Picker Modal
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerModalContent: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pickerModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937' },
  pickerOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  pickerOptionText: { fontSize: 16, color: '#4b5563' },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },

  // Timeline
  eventRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  eventInfo: { flex: 1 },
  eventRowTitle: { fontSize: 16, fontWeight: 'bold', color: '#1f2937' },
  eventRowPlayer: { fontSize: 14, color: '#6b7280' },
  eventRowMeta: { alignItems: 'flex-end' },
  eventRowTime: { fontSize: 14, fontWeight: 'bold', color: '#dc2626', marginBottom: 4 },

  // Info
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoLabel: { color: '#6b7280', fontWeight: 'bold' },
  infoValue: { color: '#1f2937', fontWeight: 'bold' },

  // Summary
  summaryBox: { flexDirection: 'row', backgroundColor: '#f9fafb', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#e5e7eb' },
  summaryCol: { flex: 1, alignItems: 'center' },
  summaryTeam: { fontSize: 16, fontWeight: 'bold', color: '#4b5563', marginBottom: 12 },
  summaryScore: { fontSize: 36, fontWeight: '900', color: '#1f2937' },
});
