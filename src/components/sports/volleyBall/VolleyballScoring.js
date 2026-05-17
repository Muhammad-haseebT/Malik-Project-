import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator, FlatList } from "react-native";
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
  POINT: { icon: "🏐", label: "Rally Point" },
  ACE: { icon: "🎯", label: "Service Ace" },
  BLOCK: { icon: "🛡", label: "Block" },
  ATTACK_ERROR: { icon: "❌", label: "Attack Error" },
  SERVICE_ERROR: { icon: "⚡", label: "Service Error" },
  SUBSTITUTION: { icon: "↔", label: "Substitution" },
  TIMEOUT: { icon: "⏸", label: "Timeout" },
  END_SET: { icon: "🔔", label: "Set End" },
};

const POINT_TYPES = [
  { key: "POINT", emoji: "🏐", label: "Rally Point", desc: "Team wins rally" },
  { key: "ACE", emoji: "🎯", label: "Service Ace", desc: "+Point to server" },
  { key: "BLOCK", emoji: "🛡", label: "Block", desc: "+Point to blocker" },
  { key: "ATTACK_ERROR", emoji: "❌", label: "Attack Error", desc: "+Point to opponent" },
  { key: "SERVICE_ERROR", emoji: "⚡", label: "Service Error", desc: "+Point to opponent" },
];

function useSetTimer(setStartTime, status) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!setStartTime || status !== "LIVE") {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.floor((Date.now() - setStartTime) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [setStartTime, status]);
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

export default function VolleyballScoring({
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
    team1Sets: 0,
    team2Sets: 0,
    currentSet: 1,
    status: "LIVE",
    team1Timeouts: 0,
    team2Timeouts: 0,
    setStartTime: null,
    setsToWin: 3,
    pointsToWin: 25,
    pointsPerSet: 25,
    finalSetPoints: 15,
    volleyballEvents: [],
    comment: "",
  });

  const [team1P, setTeam1P] = useState([]);
  const [team2P, setTeam2P] = useState([]);
  const [team1Active, setTeam1Active] = useState([]);
  const [team2Active, setTeam2Active] = useState([]);

  const [modalType, setModalType] = useState(null);
  const [wizStep, setWizStep] = useState(1);
  const [selType, setSelType] = useState(null);
  const [selTeam, setSelTeam] = useState(null);
  const [selPlayer, setSelPlayer] = useState(null);
  const [selOut, setSelOut] = useState(null);
  const [selIn, setSelIn] = useState(null);

  const [activeTab, setActiveTab] = useState("Scoring");
  const [toast, setToast] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [mediaId, setMediaId] = useState(null);
  const [showFav, setShowFav] = useState(false);

  const timer = useSetTimer(score.setStartTime, score.status);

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
  }, [scorerId]);

  useEffect(() => {
    if (score.status === "COMPLETED" || status === "COMPLETED") {
      setActiveTab("Scoring");
      setShowFav(true);
    }
  }, [score.status, status]);

  useEffect(() => {
    (async () => {
      if (!team1Id || !team2Id) return;
      const [p1, p2] = await Promise.all([
        getPlayersByTeamId(team1Id),
        getPlayersByTeamId(team2Id),
      ]);
      setTeam1P(p1 || []);
      setTeam2P(p2 || []);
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
      if (d.team1OnField?.length) setTeam1Active(d.team1OnField);
      if (d.team2OnField?.length) setTeam2Active(d.team2OnField);
      setScore((p) => ({
        ...p,
        ...d,
        team1Sets: Number(d.team1Sets ?? p.team1Sets),
        team2Sets: Number(d.team2Sets ?? p.team2Sets),
        setsToWin: Number(d.setsToWin ?? p.setsToWin) || 3,
      }));
      setWaiting(false);
      if (d.comment === "UNDO") showToast("↩ Undo successful", "info");
      if (d.status === "COMPLETED") showToast("🏆 Match Complete!", "info");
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
    setModalType(null);
    setWizStep(1);
    setSelType(null);
    setSelTeam(null);
    setSelPlayer(null);
    setSelOut(null);
    setSelIn(null);
  };

  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const onFieldPlayers = () => selTeam === team1Id ? team1Active : team2Active;
  const benchPlayers = () => {
    const onField = selTeam === team1Id ? team1Active : team2Active;
    const all = selTeam === team1Id ? team1P : team2P;
    const ids = new Set(onField.map((p) => p.id));
    return all.filter((p) => !ids.has(p.id));
  };

  const isCompleted = score.status === "COMPLETED";
  const stw = Number(score.setsToWin) || 3;
  const totalPlayed = (Number(score.team1Sets) || 0) + (Number(score.team2Sets) || 0);
  const setLabel = totalPlayed === (stw * 2 - 2) ? "Tiebreak" : `Set ${score.currentSet}`;

  const renderScoring = () => (
    <PanelWrapper>
      <PanelHeading title="Live Scoring" />

      {isCompleted ? (
        <View style={styles.completedCard}>
          <Icon name="award" size={64} color="#eab308" />
          <Text style={styles.completedTitle}>Match Completed!</Text>
          <View style={styles.finalScoreRow}>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#3b82f6'}]}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Sets) || 0} toWin={stw} color="#3b82f6" />
            </View>
            <Text style={styles.finalSetsScore}>{score.team1Sets} – {score.team2Sets}</Text>
            <View style={styles.finalTeamBox}>
              <Text style={[styles.finalTeamName, {color: '#f43f5e'}]}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Sets) || 0} toWin={stw} color="#f43f5e" />
            </View>
          </View>

          {score.team1Sets > score.team2Sets ? (
            <View style={styles.winnerBadge}>
              <Text style={styles.winnerBadgeText}>🏆 {team1Name} Wins!</Text>
            </View>
          ) : score.team2Sets > score.team1Sets ? (
            <View style={styles.winnerBadge}>
              <Text style={styles.winnerBadgeText}>🏆 {team2Name} Wins!</Text>
            </View>
          ) : (
            <View style={styles.drawBadge}>
              <Text style={styles.drawBadgeText}>🤝 Match Drawn</Text>
            </View>
          )}

          <TouchableOpacity style={styles.timelineBtn} onPress={() => setActiveTab("Events")}>
            <Text style={styles.timelineBtnText}>View Full Timeline →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.timerBox}>
            <Text style={styles.timerText}>{setLabel} — {timer.mins}:{timer.secs}</Text>
          </View>

          <View style={styles.scoreboard}>
            <View style={styles.scoreSide}>
              <Text style={[styles.scoreTeamName, {color: '#3b82f6'}]} numberOfLines={1}>{team1Name}</Text>
              <ScoreCircles won={Number(score.team1Sets) || 0} toWin={stw} color="#3b82f6" />
            </View>
            <View style={styles.scoreDisplay}>
              <Text style={styles.pointsText}>{score.team1Points}</Text>
              <Text style={styles.scoreSeparator}>-</Text>
              <Text style={styles.pointsText}>{score.team2Points}</Text>
            </View>
            <View style={styles.scoreSide}>
              <Text style={[styles.scoreTeamName, {color: '#f43f5e'}]} numberOfLines={1}>{team2Name}</Text>
              <ScoreCircles won={Number(score.team2Sets) || 0} toWin={stw} color="#f43f5e" />
            </View>
          </View>

          <View style={styles.infoStrip}>
            <Text style={styles.infoStripText}>TOs: <Text style={styles.bold}>{score.team1Timeouts}</Text> – <Text style={styles.bold}>{score.team2Timeouts}</Text></Text>
            <Text style={styles.infoStripText}>Sets: <Text style={[styles.bold, {color: '#dc2626'}]}>{score.team1Sets}–{score.team2Sets}</Text></Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventStrip}>
            {score.volleyballEvents?.slice(-10).reverse().map((ev, i) => {
              const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
              return (
                <TouchableOpacity key={i} style={styles.eventBox} onPress={() => ev.id && setMediaId(ev.id)}>
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventIcon}>{cfg.icon}</Text>
                    <Text style={styles.eventTime}>{ev.eventTimeSeconds != null ? `${Math.floor(ev.eventTimeSeconds / 60)}'` : "—"}{ev.setNumber ? ` (S${ev.setNumber})` : ""}</Text>
                    {ev.id && <Icon name="camera" size={12} color="#0ea5e9" />}
                  </View>
                  <Text style={styles.eventScorer} numberOfLines={1}>{ev.playerName || ev.teamName || cfg.label}</Text>
                </TouchableOpacity>
              );
            })}
            {(!score.volleyballEvents || score.volleyballEvents.length === 0) && (
              <Text style={styles.emptyEventsText}>No recent events</Text>
            )}
          </ScrollView>

          {/* Action Pad */}
          {!modalType && isAdminRef.current && (
            <View style={[styles.actionPad, waiting && styles.disabledPad]}>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => setModalType("point")}>
                <Text style={UI_CLASSES.primaryBtnText}>Record Point</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.primaryBtn} onPress={() => setModalType("sub")}>
                <Text style={UI_CLASSES.primaryBtnText}>Substitution</Text>
              </TouchableOpacity>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionBtnSmall} onPress={() => setModalType("timeout")}>
                  <Text style={styles.actionBtnSmallText}>⏸ Timeout</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtnSmall} onPress={() => setModalType("endSet")}>
                  <Text style={styles.actionBtnSmallText}>🔔 End Set</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.undoBtn} onPress={() => send({ eventType: "UNDO" })}>
                <Text style={styles.undoBtnText}>UNDO LAST EVENT</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Wizards */}
          {modalType === "point" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Record Point" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selType}
                  onValueChange={(val) => { setSelType(val); setWizStep(2); }}
                  items={POINT_TYPES.map(t => ({id: t.key, name: `${t.emoji} ${t.label}`}))}
                  placeholder="Select Point Type"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selTeam}
                    onValueChange={(val) => { setSelTeam(val); setWizStep(3); }}
                    items={[{id: team1Id, name: team1Name}, {id: team2Id, name: team2Name}]}
                    placeholder={["ATTACK_ERROR", "SERVICE_ERROR"].includes(selType) ? "Team that made the error" : "Team that scored"}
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
                    items={onFieldPlayers().map(p => ({id: p.id ?? p.playerId, name: p.name ?? p.playerName}))}
                    placeholder="Select Player (Optional)"
                  />
                  <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => {
                    const p = { eventType: selType, teamId: selTeam };
                    if (selPlayer) p.playerId = selPlayer;
                    send(p);
                    closeModal();
                  }}>
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM POINT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.skipBtn} onPress={() => {
                    send({ eventType: selType, teamId: selTeam });
                    closeModal();
                  }}>
                    <Text style={styles.skipBtnText}>Skip Player & Confirm</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {modalType === "sub" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Substitution" onClose={closeModal} />
              {wizStep === 1 && (
                <CustomPicker
                  value={selTeam}
                  onValueChange={(val) => { setSelTeam(val); setWizStep(2); }}
                  items={[{id: team1Id, name: team1Name}, {id: team2Id, name: team2Name}]}
                  placeholder="Select Team"
                />
              )}
              {wizStep === 2 && (
                <>
                  <CustomPicker
                    value={selOut}
                    onValueChange={(val) => { setSelOut(val); setWizStep(3); }}
                    items={onFieldPlayers().map(p => ({id: p.id ?? p.playerId, name: p.name ?? p.playerName}))}
                    placeholder="Select Player OUT"
                  />
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(1)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
              {wizStep === 3 && (
                <>
                  <CustomPicker
                    value={selIn}
                    onValueChange={(val) => setSelIn(val)}
                    items={benchPlayers().map(p => ({id: p.id ?? p.playerId, name: p.name ?? p.playerName}))}
                    placeholder="Select Player IN"
                  />
                  <TouchableOpacity 
                    style={[UI_CLASSES.confirmBtn, !selIn && {opacity: 0.5}]} 
                    disabled={!selIn}
                    onPress={() => {
                      send({ eventType: "SUBSTITUTION", teamId: selTeam, outPlayerId: selOut, inPlayerId: selIn });
                      closeModal();
                    }}
                  >
                    <Text style={UI_CLASSES.confirmBtnText}>CONFIRM SUB</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={UI_CLASSES.backBtn} onPress={() => setWizStep(2)}>
                    <Text style={UI_CLASSES.backBtnText}>Back</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {modalType === "timeout" && (
            <View style={styles.wizardCard}>
              <WizardHeader title="Timeout" onClose={closeModal} />
              <TouchableOpacity 
                style={[UI_CLASSES.confirmBtn, score.team1Timeouts >= 2 && {opacity: 0.5}]} 
                disabled={score.team1Timeouts >= 2}
                onPress={() => { send({ eventType: "TIMEOUT", teamId: team1Id }); closeModal(); }}
              >
                <Text style={UI_CLASSES.confirmBtnText}>{team1Name} Timeout ({score.team1Timeouts}/2)</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[UI_CLASSES.confirmBtn, {marginTop: 12}, score.team2Timeouts >= 2 && {opacity: 0.5}]} 
                disabled={score.team2Timeouts >= 2}
                onPress={() => { send({ eventType: "TIMEOUT", teamId: team2Id }); closeModal(); }}
              >
                <Text style={UI_CLASSES.confirmBtnText}>{team2Name} Timeout ({score.team2Timeouts}/2)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={UI_CLASSES.backBtn} onPress={closeModal}>
                <Text style={UI_CLASSES.backBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          {modalType === "endSet" && (
            <View style={styles.wizardCard}>
              <WizardHeader title={`End ${setLabel}?`} onClose={closeModal} />
              <Text style={styles.wizardSubtitle}>Current: {score.team1Points} – {score.team2Points}</Text>
              <TouchableOpacity style={UI_CLASSES.confirmBtn} onPress={() => { send({ eventType: "END_SET" }); closeModal(); }}>
                <Text style={UI_CLASSES.confirmBtnText}>CONFIRM END SET</Text>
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
          { label: "Sets Won", t1: score.team1Sets, t2: score.team2Sets },
          { label: "Current Points", t1: score.team1Points, t2: score.team2Points },
          { label: "Timeouts Used", t1: score.team1Timeouts, t2: score.team2Timeouts },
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
        {score.volleyballEvents?.slice().reverse().map((ev, i) => {
          const cfg = EV[ev.eventType?.toUpperCase()] ?? { icon: "📌", label: ev.eventType };
          return (
            <View key={i} style={styles.eventItem}>
              <View style={styles.eventIconBox}>
                <Text style={styles.eventIconLarge}>{cfg.icon}</Text>
              </View>
              <View style={styles.eventContent}>
                <View style={styles.eventHeaderRow}>
                  <Text style={styles.eventTitleText}>{cfg.label}</Text>
                  <Text style={styles.eventTimeText}>{ev.eventTimeSeconds != null ? Math.floor(ev.eventTimeSeconds / 60) : "—"}' S{ev.setNumber}</Text>
                </View>
                <Text style={styles.eventDescText}>
                  {ev.playerName ? `Player: ${ev.playerName} ` : ""}
                  {ev.teamName ? `(${ev.teamName})` : ""}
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
        {(!score.volleyballEvents || score.volleyballEvents.length === 0) && (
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
          <Text style={styles.infoLabel}>Current Set</Text>
          <Text style={styles.infoValue}>{setLabel}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Sets to Win</Text>
          <Text style={styles.infoValue}>{stw}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Points Per Set</Text>
          <Text style={styles.infoValue}>{score.pointsPerSet}</Text>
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
        <Media ballId={mediaId} matchId={matchId} onClose={() => setMediaId(null)} />
      )}

      {showFav && (
        <FavouritePlayerModal matchId={matchId} onClose={() => setShowFav(false)} visible={showFav} />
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
  completedTitle: { fontSize: 24, fontWeight: '900', color: '#dc2626', marginVertical: 12 },
  finalScoreRow: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 20 },
  finalTeamBox: { alignItems: 'center', gap: 4 },
  finalTeamName: { fontSize: 14, fontWeight: 'bold' },
  finalSetsScore: { fontSize: 36, fontWeight: '900', color: '#1f2937' },
  winnerBadge: { backgroundColor: '#facc15', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 99, marginBottom: 20 },
  winnerBadgeText: { fontWeight: '900', fontSize: 18, color: '#713f12' },
  drawBadge: { backgroundColor: '#f3f4f6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 99, marginBottom: 20 },
  drawBadgeText: { fontWeight: '900', fontSize: 18, color: '#4b5563' },
  timelineBtn: { width: '100%', backgroundColor: '#dc2626', padding: 16, borderRadius: 12, alignItems: 'center' },
  timelineBtnText: { color: 'white', fontWeight: 'bold' },

  timerBox: { alignItems: 'center', marginBottom: 12 },
  timerText: { fontSize: 18, fontWeight: 'bold', color: '#64748b' },
  scoreboard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 12 },
  scoreSide: { flex: 1, alignItems: 'center', gap: 4 },
  scoreTeamName: { fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  scoreDisplay: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: '#cbd5e1' },
  pointsText: { fontSize: 36, fontWeight: '900', color: '#1e293b' },
  scoreSeparator: { fontSize: 28, color: '#dc2626', fontWeight: 'bold' },

  infoStrip: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 12 },
  infoStripText: { fontSize: 14, color: '#4b5563' },
  bold: { fontWeight: 'bold' },

  eventStrip: { flexDirection: 'row', marginBottom: 20 },
  eventBox: { width: 120, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 10, marginRight: 8, alignItems: 'center' },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  eventIcon: { fontSize: 18 },
  eventTime: { fontSize: 10, fontWeight: 'bold', color: '#64748b' },
  eventScorer: { fontSize: 11, fontWeight: 'bold', textAlign: 'center' },
  emptyEventsText: { textAlign: 'center', width: '100%', paddingVertical: 20, color: '#94a3b8' },

  actionPad: { backgroundColor: '#dc2626', padding: 12, borderRadius: 16, gap: 12 },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtnSmall: { flex: 1, backgroundColor: 'white', padding: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#fecaca' },
  actionBtnSmallText: { color: '#dc2626', fontWeight: '900', fontSize: 16 },
  undoBtn: { backgroundColor: 'white', padding: 12, borderRadius: 10, alignItems: 'center' },
  undoBtnText: { color: '#dc2626', fontWeight: '900', fontSize: 18 },
  disabledPad: { opacity: 0.5 },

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

  eventsList: { padding: 4 },
  eventItem: { flexDirection: 'row', marginBottom: 16, backgroundColor: '#f8fafc', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  eventIconBox: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  eventIconLarge: { fontSize: 24 },
  eventContent: { flex: 1, marginLeft: 12 },
  eventHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  eventTitleText: { fontWeight: 'bold', fontSize: 16, color: '#dc2626' },
  eventTimeText: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold' },
  eventDescText: { fontSize: 14, color: '#475569' },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  mediaBtnText: { color: '#dc2626', fontSize: 12, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', padding: 40, color: '#94a3b8', fontWeight: 'bold' },

  infoCard: { padding: 8, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  infoLabel: { fontWeight: 'bold', color: '#64748b' },
  infoValue: { fontWeight: '900', color: '#1e293b' },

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
