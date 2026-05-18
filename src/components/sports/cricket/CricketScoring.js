import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator, Alert, Linking, Share, Image, TextInput } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from "@react-navigation/native";

import {
  handleRuns,
  handleUndo,
  handleEndInnings,
  handleSuperOver,
} from "./scoring";
import { getPlayersByTeamId } from "../../../api/teamApi";
import Extras from "./modals/Extras";
import Out from "./modals/Out";
import { getScoreCard } from "../../../api/matchApi";
import MatchSummary from "./modals/Summary";
import MatchBalls from "./modals/MatchBalls";
import Media from "./modals/Media";
import FavouritePlayerModal from "./modals/FavouritePlayerModal";
import MoreModal from "./modals/MoreModal";
import SubstituteModal from "./modals/SubstituteModal";
import config from "../../../../config";
import { 
  getMediaByMatchId, 
  getMatchFavouriteMediaIds, 
  getAccountFavouriteMedia, 
  toggleFavouriteMedia 
} from "../../../api/mediaApi";

import MilestonePopup from "../../common/MilestonePopup";
import { detectCricketMilestone } from "../../../utils/milestoneDetector";

const ALL_MODALS_OFF = {
  mainModal: false,
  playerSelectModal: false,
  bowlerModal: false,
  batsmanModal: false,
  extraModal: false,
  outModal: false,
  end_InningsModal: false,
  end_InningsAndSuperOverModal: false,
  moreModal: false,
  favPlayerModal: false,
  subModal: false,
};

const playerName = (player, fallback = 'Player') => player?.name || player?.playerName || fallback;

// Custom Picker
function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(item => String(item.id) === String(value));

  return (
    <>
      <TouchableOpacity 
        style={styles.pickerButton} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? playerName(selectedItem) : placeholder}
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
                    {playerName(item)}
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
    </>
  );
}

export default function CricketScoring({
  matchId,
  status,
  team1Id,
  team2Id,
  bTeamId,
  team1Name,
  team2Name,
  battingTeamName,
  inningsId,
  scorerId,
  mediaScorerUsername,
  isDoubleWicket = false,
  isCommentator = false,
  commentatorUsername = "",
}) {
  const navigation = useNavigation();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const nav = ["Scoring", "Summary", "Scorecard", "Balls", "Media", "Favourites", "Info"];
  const [activeTab, setActiveTab] = useState("Scoring");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [isNoballs, setIsNoballs] = useState(false);
  const chatSocketRef = useRef(null);
  const chatScrollViewRef = useRef(null);

  useEffect(() => {
    if (activeTab === "Scoring") {
      setTimeout(() => {
        chatScrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [chatMessages, activeTab]);

  const firstInningsRef = useRef(true);

  const [user, setUser] = useState("");
  const [strikerId, setStrikerId] = useState(null);
  const [nonStrikerId, setNonStrikerId] = useState(null);
  const [bowlerId, setBowlerId] = useState(null);
  const [fielderId, setFielderId] = useState(null);
  const [outPlayerId, setOutPlayerId] = useState(null);
  const [team1Players, setTeam1Players] = useState([]);
  const [team2Players, setTeam2Players] = useState([]);

  const player1IdRef = useRef(null);
  const player2IdRef = useRef(null);
  const socketRef = useRef(null);
  const isEndingMatch = useRef(false);
  const rolesRef = useRef({
    isAdmin: false,
    isScorer: false,
    isMediaPerson: false,
  });

  const [milestone, setMilestone] = useState(null);
  const onDismissRef = useRef(() => setMilestone(null));
  const prevDataRef = useRef(null);

  const [modals, setModals] = useState({
    mainModal: false,
    playerSelectModal: false,
    bowlerModal: false,
    batsmanModal: false,
    extraModal: false,
    outModal: false,
    end_InningsModal: false,
    moreModal: false,
    favPlayerModal: false,
    end_InningsAndSuperOverModal: false,
    subModal: false, // ← fix: was missing, caused substitute to never open
  });
  const [availableBatters, setAvailableBatters] = useState([]);
  const [availableBowlers, setAvailableBowlers] = useState([]);

  const openModal = (name) => {
    if (name !== "outModal") {
      setIsNoballs(false);
    }
    setModals({ ...ALL_MODALS_OFF, [name]: true });
  };
  const closeAllModals = () => {
    setIsNoballs(false);
    setModals(ALL_MODALS_OFF);
  };

  const [isAdmin, setIsAdmin] = useState(false);
  const [isScorer, setIsScorer] = useState(false);
  const [isMediaPerson, setIsMediaPerson] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [isSuperOverPending, setIsSuperOverPending] = useState(false);
  const [isSuperOver, setIsSuperOver] = useState(false);
  const [isSuperOverInnings, setIsSuperOverInnings] = useState(1);
  const [bowlingTeamId, setBowlingTeamId] = useState(
    bTeamId === team1Id ? team2Id : team1Id,
  );
  const [data, setData] = useState({
    runs: 0,
    overs: 0,
    wickets: 0,
    balls: 0,
    status: "LIVE",
    target: 0,
    extras: 0,
    teamId: 1,
    matchId: 1,
    inningsId: inningsId,
    batsmanId: null,
    nonStrikerId: null,
    bowlerId: null,
    fielderId: null,
    outPlayerId: null,
    runsOnThisBall: 0,
    extrasThisBall: 0,
    extra: 0,
    extraType: null,
    event: null,
    eventType: null,
    dismissalType: null,
    isLegal: null,
    undo: false,
    four: false,
    six: false,
    firstInnings: true,
    crr: 0.0,
    rrr: 0.0,
    comment: null,
    mediaId: null,
    batsman1Stats: null,
    batsman2Stats: null,
    bowlerStats: null,
    cricketBalls: null,
  });

  const [team1Scorecard, setTeam1Scorecard] = useState([]);
  const [cardFor, setCardFor] = useState(1);
  const [scorecardLoading, setScorecardLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [battingTeamId, setBattingTeamId] = useState(bTeamId);
  const [selectedBallId, setSelectedBallId] = useState(null);

  const [matchMedia, setMatchMedia] = useState([]);
  const [favMediaIds, setFavMediaIds] = useState(new Set());
  const [mediaLoading, setMediaLoading] = useState(false);

  const [accountFavMedia, setAccountFavMedia] = useState([]);
  const [favLoading, setFavLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const accountStr = await AsyncStorage.getItem("account");
        if (accountStr) {
          const parsedUser = JSON.parse(accountStr);
          setUser(parsedUser);

          const role = parsedUser.role?.toUpperCase();
          const username = parsedUser.username;

          const a = role === "ADMIN";
          const s = a || username == scorerId;
          const m = a || username == mediaScorerUsername;

          rolesRef.current = { isAdmin: a, isScorer: s, isMediaPerson: m };
          setIsAdmin(a);
          setIsScorer(s);
          setIsMediaPerson(m);
        }
        if (status == "COMPLETED") {
          fetchPlayers();
          openModal("favPlayerModal");
        }
      } catch (error) {
        console.error("Error parsing user cookie:", error);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPlayers = async () => {
    if (!team1Id || !team2Id) return;
    try {
      let t1 = await getPlayersByTeamId(team1Id);
      let t2 = await getPlayersByTeamId(team2Id);
      setTeam1Players(t1 || []);
      setTeam2Players(t2 || []);
    } catch (e) {
      console.error("Error fetching players:", e);
    }
  };

  const fetchMedia = async () => {
    setMediaLoading(true);
    try {
      const res = await getMediaByMatchId(matchId);
      setMatchMedia(res || []);
    } catch (e) { console.error(e); }
    finally { setMediaLoading(false); }
  };

  const fetchAccountFavs = async () => {
    const accId = user?.id;
    if (!accId) return;
    setFavLoading(true);
    try {
      const res = await getAccountFavouriteMedia(accId);
      setAccountFavMedia(res || []);
    } catch (e) { console.error(e); }
    finally { setFavLoading(false); }
  };

  const fetchMatchFavs = async () => {
    const accId = user?.id;
    if (!accId) return;
    try {
      const res = await getMatchFavouriteMediaIds(accId, matchId);
      setFavMediaIds(new Set(res || []));
    } catch (e) { console.error(e); }
  };

  const toggleFav = async (mediaId) => {
    const accId = user?.id;
    if (!accId) {
      Alert.alert("Error", "Must be logged in to favourite media");
      return;
    }
    const isFav = favMediaIds.has(mediaId);
    
    // Optimistic UI update
    setFavMediaIds(prev => {
      const n = new Set(prev);
      isFav ? n.delete(mediaId) : n.add(mediaId);
      return n;
    });

    try {
      await toggleFavouriteMedia(accId, mediaId, matchId);
    } catch (e) {
      console.error("Error toggling fav:", e);
      // Revert on error
      setFavMediaIds(prev => {
        const n = new Set(prev);
        isFav ? n.add(mediaId) : n.delete(mediaId);
        return n;
      });
    }
  };

  useEffect(() => {
    if (activeTab === "Media") {
      fetchMedia();
      fetchMatchFavs();
    } else if (activeTab === "Favourites") {
      fetchAccountFavs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);
  
  // Web parity: team1Players = batters, team2Players = bowlers
  // firstInnings: batting = bTeamId → team1Players, bowling = other → team2Players
  // secondInnings: batting = other → team1Players, bowling = bTeamId → team2Players
  const fetchTeamPlayers = async () => {
    // Guard: bail if any ID is missing — prevents /team/undefined/players → 400
    if (!bTeamId || !team1Id || !team2Id) return;
    try {
      let t1, t2;
      if (data.firstInnings) {
        t1 = await getPlayersByTeamId(bTeamId);
        t2 = await getPlayersByTeamId(bTeamId == team1Id ? team2Id : team1Id);
      } else {
        t1 = await getPlayersByTeamId(bTeamId == team1Id ? team2Id : team1Id);
        t2 = await getPlayersByTeamId(bTeamId);
      }
      setTeam1Players(t1 || []);
      setTeam2Players(t2 || []);
    } catch (e) {
      console.error('Error fetching team players:', e);
    }
  };

  const fetchTeamPlayersForSuperOver = async (battingId) => {
    if (!battingId || !team1Id || !team2Id) return;
    try {
      const t1 = await getPlayersByTeamId(battingId);
      const t2 = await getPlayersByTeamId(battingId == team1Id ? team2Id : team1Id);
      setTeam1Players(t1 || []);
      setTeam2Players(t2 || []);
      setAvailableBatters(t1 || []);
      setAvailableBowlers(t2 || []);
    } catch (e) {
      console.error('Super Over player fetch error', e);
    }
  };

  const normalizeStats = (receivedData) => {
    const stats1 = receivedData.batsman1Stats;
    const stats2 = receivedData.batsman2Stats;

    if (!player1IdRef.current && stats1?.playerId) {
      player1IdRef.current = stats1.playerId;
      player2IdRef.current = stats2?.playerId;
      return receivedData;
    }

    if (
      stats1?.playerId != null &&
      stats2?.playerId != null &&
      stats1.playerId == player2IdRef.current &&
      stats2.playerId == player1IdRef.current
    ) {
      return {
        ...receivedData,
        batsman1Stats: stats2,
        batsman2Stats: stats1,
      };
    }

    return receivedData;
  };

  const hydrateSuperOverState = (receivedData) => {
    if (!receivedData?.superOver) return false;

    setIsSuperOver(true);
    setIsSuperOverPending(false);

    const restoredSuperOverInnings = receivedData.firstInnings === false ? 2 : 1;
    setIsSuperOverInnings(restoredSuperOverInnings);

    const originalBowlingTeamId = bTeamId === team1Id ? team2Id : team1Id;
    if (restoredSuperOverInnings === 2) {
      setBattingTeamId(originalBowlingTeamId);
      setBowlingTeamId(bTeamId);
    } else {
      setBattingTeamId(bTeamId);
      setBowlingTeamId(originalBowlingTeamId);
    }

    return true;
  };

  useEffect(() => {
    setBattingTeamId(bTeamId);

    if (status === "LIVE") {
      fetchTeamPlayers();
      
      let socketBase = config.SOCKET_URL;
      if (!socketBase && config.BASE_URL) {
        socketBase = config.BASE_URL.replace(/^http/, 'ws').replace(/\/api$/, '');
      }
      // Ensure we don't double append /ws if it's already there
      const wsPath = socketBase.endsWith('/ws') ? '' : '/ws';
      const socketUrl = `${socketBase}${wsPath}?matchId=${matchId}`;
      const ws = new WebSocket(socketUrl);

      ws.onopen = () => {
        console.log("Connected to WebSocket server");
        socketRef.current = ws;
      };

      ws.onmessage = async (event) => {
        const receivedData = JSON.parse(event.data);
        console.log("Received:", receivedData);

        const inningsChanged = firstInningsRef.current !== receivedData.firstInnings;
        firstInningsRef.current = receivedData.firstInnings;

        if (inningsChanged) {
          setAvailableBatters([]);
          setAvailableBowlers([]);
          player1IdRef.current = null;
          player2IdRef.current = null;
        }

        const normalized = normalizeStats(receivedData);

        // Milestone Detection
        if (prevDataRef.current) {
          const mlstn = detectCricketMilestone(normalized.cricketBalls, normalized, prevDataRef.current);
          if (mlstn) setMilestone(mlstn);
        }
        prevDataRef.current = normalized;

        const superOverRestored = hydrateSuperOverState(normalized);
        setData(normalized);
        setIsWaiting(false);
        if (normalized.availableBatters) {
          setAvailableBatters(normalized.availableBatters);
        }
        if (normalized.availableBowlers) {
          setAvailableBowlers(normalized.availableBowlers);
        }
        handleModalLogic(normalized, superOverRestored);

        // Match ended
        if (isEndingMatch.current) {
          isEndingMatch.current = false;
          openModal("favPlayerModal");
        }
      };

      ws.onclose = () => {
        console.log("Disconnected from WebSocket server");
        socketRef.current = null;
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      return () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let isActive = true;
    const shouldConnect = (activeTab === "Scoring" || isCommentator) && !canEdit;

    if (shouldConnect) {
      if (!chatSocketRef.current) {
        let socketBase = config.SOCKET_URL;
        if (!socketBase && config.BASE_URL) {
          socketBase = config.BASE_URL.replace(/^http/, 'ws').replace(/\/api$/, '');
        }
        // Replace /ws with /ws/chat
        const chatBase = socketBase.endsWith('/ws')
          ? socketBase.replace(/\/ws$/, '/ws/chat')
          : socketBase + '/ws/chat';

        const finalUrl = `${chatBase}?matchId=${matchId}&username=${commentatorUsername || ""}`;

        const ws = new WebSocket(finalUrl);
        chatSocketRef.current = ws;

        ws.onopen = () => {
          console.log("Chat connected to WebSocket");
        };

        ws.onmessage = (event) => {
          if (!isActive) return;
          try {
            const msg = JSON.parse(event.data);
            setChatMessages((prev) => {
              // Deduplicate messages with identical content, sender, and timestamp
              const isDuplicate = prev.some(
                (existing) =>
                  existing.message === msg.message &&
                  existing.username === msg.username &&
                  existing.timestamp === msg.timestamp
              );
              if (isDuplicate) return prev;

              const updated = [...prev, msg];
              if (updated.length > 100) {
                return updated.slice(updated.length - 100);
              }
              return updated;
            });
          } catch (e) {
            console.error("Error parsing chat message JSON:", e);
          }
        };

        ws.onclose = () => {
          chatSocketRef.current = null;
        };

        ws.onerror = (error) => {
          console.error("Chat WebSocket error:", error);
        };
      }
    } else {
      if (chatSocketRef.current) {
        chatSocketRef.current.close();
        chatSocketRef.current = null;
      }
    }

    return () => {
      isActive = false;
      if (chatSocketRef.current) {
        chatSocketRef.current.close();
        chatSocketRef.current = null;
      }
    };
  }, [activeTab, isCommentator, matchId, commentatorUsername, canEdit]);

  const handleModalLogic = (receivedData, superOverRestored = false) => {
    const { isAdmin, isScorer, isMediaPerson } = rolesRef.current;
    if (!isAdmin && !isScorer && !isMediaPerson) return;

    if (superOverRestored) {
      if (
        receivedData.balls === 0 &&
        receivedData.overs === 0 &&
        receivedData.wickets === 0 &&
        receivedData.runs === 0 &&
        (!receivedData.batsmanId || !receivedData.nonStrikerId || !receivedData.bowlerId)
      ) {
        openModal("playerSelectModal");
        return;
      }

      if (receivedData.comment === "End_Innings") {
        openModal("end_InningsAndSuperOverModal");
        return;
      }

      if (receivedData.balls === 0 && receivedData.overs !== 0) {
        openModal("bowlerModal");
        return;
      }

      openModal("mainModal");
      return;
    }

    if (receivedData.comment === "Super_Over") {
      setIsSuperOverPending(true);
      openModal("end_InningsAndSuperOverModal");
      return;
    }

    if (receivedData.comment === "DLS_UPDATED") {
      openModal("mainModal");
      return;
    }

    if (receivedData.comment === "End_Innings") {
      openModal("end_InningsModal");
      return;
    }

    if (
      receivedData.balls === 0 &&
      receivedData.overs === 0 &&
      receivedData.wickets === 0 &&
      receivedData.runs === 0
    ) {
      openModal("playerSelectModal");
      return;
    }

    openModal("mainModal");

    if (receivedData.balls === 0 && receivedData.overs !== 0) {
      openModal("bowlerModal");
    }
  };

  const handleStartMatch = () => {
    if (!strikerId || !nonStrikerId || !bowlerId) {
      Alert.alert('Error', 'Please select all players!');
      return;
    }

    // Resolve batter names from the correct array (team1Players = current batters)
    // Resolve bowler name from team2Players (current bowlers)
    const batters = isSuperOver && availableBatters.length > 0 ? availableBatters
      : data.firstInnings ? team1Players : team2Players;
    const bowlerPool = isSuperOver && availableBowlers.length > 0 ? availableBowlers
      : data.firstInnings ? team2Players : team1Players;

    const player1 = batters.find((p) => String(p.id) === String(strikerId));
    const player2 = batters.find((p) => String(p.id) === String(nonStrikerId));
    const bowlerPlayer = bowlerPool.find((p) => String(p.id) === String(bowlerId));

    player1IdRef.current = Number(strikerId);
    player2IdRef.current = Number(nonStrikerId);

    setData((prev) => ({
      ...prev,
      batsmanId: Number(strikerId),
      nonStrikerId: Number(nonStrikerId),
      bowlerId: Number(bowlerId),
      batsman1Stats: {
        playerId: Number(strikerId),
        playerName: playerName(player1, 'Batsman 1'),
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
      },
      batsman2Stats: {
        playerId: Number(nonStrikerId),
        playerName: playerName(player2, 'Batsman 2'),
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
      },
      bowlerStats: {
        playerId: Number(bowlerId),
        playerName: playerName(bowlerPlayer, 'Bowler'),
        wickets: 0,
        runs: 0,
        ballsBowled: 0,
      },
    }));

    openModal('mainModal');
  };

  useEffect(() => {
    if (data.batsmanId) setStrikerId(data.batsmanId);
    if (data.nonStrikerId) setNonStrikerId(data.nonStrikerId);
    if (data.bowlerId) setBowlerId(data.bowlerId);
  }, [data.batsmanId, data.nonStrikerId, data.bowlerId]);

  const handleExtraModal = (extraType) => {
    setData((prev) => ({ ...prev, extraType }));
    openModal("extraModal");
  };

  const handleOutModal = () => {
    openModal("outModal");
  };

  const handlePenalty = (runs) => {
    if (!socketRef.current) return;
    setIsWaiting(true);
    socketRef.current.send(
      JSON.stringify({
        ...data,
        eventType: "penalty",
        event: String(runs),
        runsOnThisBall: runs,
      }),
    );
  };

  const handleDLS = (newTarget) => {
    if (!socketRef.current) return;
    setIsWaiting(true);
    socketRef.current.send(
      JSON.stringify({
        ...data,
        eventType: "dls",
        dlsTarget: newTarget,
        event: "0",
      }),
    );
  };

  const eventLabel = {
    wicket: "W",
    bye: "B",
    legbye: "LB",
    noball: "NB",
    wide: "WD",
    penalty: "P",
  };



  const fetchScorecard = async (team) => {
    setScorecardLoading(true);
    setCardFor(team);
    try {
      const sc =
        team === 1
          ? await getScoreCard(matchId, team1Id)
          : await getScoreCard(matchId, team2Id);
      setTeam1Scorecard(sc);
    } catch (err) {
      console.error("Scorecard fetch error:", err);
    } finally {
      setScorecardLoading(false);
    }
  };

  const {
    mainModal,
    playerSelectModal,
    bowlerModal,
    extraModal,
    outModal,
    end_InningsModal,
    moreModal,
    favPlayerModal,
    end_InningsAndSuperOverModal,
    subModal,
  } = modals;

  const canEdit = isAdmin || isScorer || isMediaPerson;
  const regularBattingTeamName = data.firstInnings
    ? battingTeamName
    : battingTeamName === team1Name
      ? team2Name
      : team1Name;
  const activeBattingTeamName =
    String(battingTeamId) === String(team1Id)
      ? team1Name
      : String(battingTeamId) === String(team2Id)
        ? team2Name
        : regularBattingTeamName;
  const inningsLabel = data.firstInnings ? "First Innings" : "Second Innings";

  const handleExportPdf = async () => {
    const pdfUrl = `${config.BASE_URL.replace('/api', '')}/match/${matchId}/scorecard/pdf`;
    try {
      await Linking.openURL(pdfUrl);
    } catch (err) {
      console.error("Error opening PDF URL:", err);
      Alert.alert("Error", "Could not open scorecard PDF.");
    }
  };

  const handleSharePdf = async () => {
    const pdfUrl = `${config.BASE_URL.replace('/api', '')}/match/${matchId}/scorecard/pdf`;
    try {
      await Share.share({
        title: 'Match Scorecard',
        message: `Check out the scorecard for match #${matchId}: ${pdfUrl}`,
        url: pdfUrl, // iOS only
      });
    } catch (err) {
      if (err.message !== "User did not share") {
        console.error("Share error:", err);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* ── Milestone popup — always on top ── */}
      {milestone && (
        <MilestonePopup milestone={milestone} onDismissRef={onDismissRef} />
      )}
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Match Center</Text>

        {status === "LIVE" && (
          <TouchableOpacity
            style={styles.headerBtnRight}
            onPress={() => openModal("favPlayerModal")}
          >
            <Icon name="heart" size={24} color="white" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content}>
        {/* ── Nav tabs ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.navScroll}>
          {nav.filter(item => status !== "LIVE" ? item !== "Scoring" : item !== "Summary").map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.navBtn, activeTab === item && styles.navBtnActive]}
              onPress={() => {
                setActiveTab(item);
                if (item === "Scorecard") fetchScorecard(1);
              }}
            >
              <Text style={[styles.navBtnText, activeTab === item && styles.navBtnTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.divider} />

        {activeTab === "Scoring" && (
          <View style={styles.padding16}>
            <Text style={styles.teamTitle}>
              {isSuperOver
                ? `${activeBattingTeamName || "Batting Team"} - Super Over`
                : regularBattingTeamName}
            </Text>
            <Text style={styles.inningsText}>
              {isSuperOver
                ? `Super Over - ${inningsLabel}`
                : inningsLabel}
            </Text>
            <Text style={styles.scoreText}>
              {data.runs}/{data.wickets}
            </Text>

            {!data.firstInnings && data.target > 0 && (
              <Text style={styles.targetText}>
                Remaining: {data.target}
                {data.rrr > 0 && ` · RRR: ${Number(data.rrr).toFixed(2)}`}
              </Text>
            )}

            <View style={styles.divider} />
            <View style={styles.statsRow}>
              <Text style={styles.statsText}>Extras {data.extra || 0}</Text>
              <Text style={styles.statsText}>Overs {data.overs}.{data.balls}</Text>
              <Text style={styles.statsText}>CRR {data.crr !== "NaN" ? Number(data.crr).toFixed(2) : "0"}</Text>
            </View>
            <View style={styles.divider} />

            {/* Batting Table */}
            <View style={styles.marginTop}>
              <Text style={styles.sectionTitle}>Batting</Text>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, {flex: 3}]}>Player</Text>
                  <Text style={styles.th}>R</Text>
                  <Text style={styles.th}>B</Text>
                  <Text style={styles.th}>4s</Text>
                  <Text style={styles.th}>6s</Text>
                  <Text style={styles.th}>SR</Text>
                </View>
                {[data.batsman1Stats, data.batsman2Stats].map((stat, i) => (
                  <View key={i} style={styles.tableRow}>
                    <View style={[styles.td, {flex: 3, flexDirection: 'row', alignItems: 'center'}]}>
                      {stat?.playerId === data.batsmanId && (
                        <Icon name="star" size={12} color="#eab308" style={{marginRight: 4}} />
                      )}
                      <Text numberOfLines={1} style={styles.tdText}>
                        {stat?.playerName || `Batsman ${i + 1}`}
                      </Text>
                    </View>
                    <Text style={styles.td}>{stat?.runs || 0}</Text>
                    <Text style={styles.td}>{stat?.ballsFaced || 0}</Text>
                    <Text style={styles.td}>{stat?.fours || 0}</Text>
                    <Text style={styles.td}>{stat?.sixes || 0}</Text>
                    <Text style={styles.td}>
                      {stat?.ballsFaced > 0
                        ? ((stat.runs / stat.ballsFaced) * 100).toFixed(2)
                        : "0.00"}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Bowling</Text>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, {flex: 3}]}>Player</Text>
                  <Text style={styles.th}>O</Text>
                  <Text style={styles.th}>W</Text>
                  <Text style={styles.th}>EC</Text>
                  <Text style={styles.th}>RC</Text>
                </View>
                <View style={styles.tableRow}>
                  <Text numberOfLines={1} style={[styles.td, styles.tdText, {flex: 3}]}>
                    {data.bowlerStats?.playerName ||
                      (battingTeamId === team1Id
                        ? team2Players.find((p) => String(p.id) === String(data.bowlerId))?.name
                        : team1Players.find((p) => String(p.id) === String(data.bowlerId))?.name)}
                  </Text>
                  <Text style={styles.td}>
                    {data.bowlerStats?.ballsBowled != null
                      ? `${Math.floor(data.bowlerStats.ballsBowled / 6)}.${data.bowlerStats.ballsBowled % 6}`
                      : "-"}
                  </Text>
                  <Text style={styles.td}>{data.bowlerStats?.wickets || 0}</Text>
                  <Text style={styles.td}>
                    {data.bowlerStats?.economy ? Number(data.bowlerStats.economy).toFixed(2) : "0"}
                  </Text>
                  <Text style={styles.td}>{data.bowlerStats?.runsConceded || "0"}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Balls timeline */}
        {activeTab === "Scoring" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.ballsTimeline}>
            <View style={styles.ballsContainer}>
              {data.cricketBalls?.map((ball, index) => {
                let bgColor = "#ca8a04"; // yellow-600
                if (ball.eventType === "wicket" || ball.eventType === "noball_runout") bgColor = "#dc2626"; // red-600
                else if (ball.eventType === "penalty") bgColor = "#f97316"; // orange-500
                else if (["bye", "legbye", "noball", "wide"].includes(ball.eventType)) bgColor = "#2563eb"; // blue-600
                else if (ball.eventType === "run") bgColor = "#16a34a"; // green-600

                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.ballWrapper}
                    disabled={!canEdit}
                    onPress={() => canEdit && setSelectedBallId(ball.id)}
                  >
                    {ball.mediaCount > 0 && (
                      <View style={styles.cameraIconWrapper}>
                        <Icon name="camera" size={12} color="white" />
                      </View>
                    )}
                    <View style={[styles.ballCircle, { backgroundColor: bgColor }]}>
                      <Text style={styles.ballText}>
                        {ball.eventType === "noball_runout"
                          ? `${ball.event}NR`
                          : ball.eventType !== "run" && ball.eventType !== "boundary"
                            ? `${ball.event}${eventLabel[ball.eventType] || ""}`
                            : ball.event}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        )}

        {/* Selected Ball Media Modal */}
        {activeTab === "Scoring" && selectedBallId && (
          <Media
            ballId={selectedBallId}
            matchId={matchId}
            onClose={() => setSelectedBallId(null)}
            onSuccess={() => {
              if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
                setIsWaiting(true);
                socketRef.current.send(
                  JSON.stringify({
                    ...data,
                    eventType: "refresh",
                    event: "0",
                  }),
                );
              }
            }}
          />
        )}

        {/* Live Commentary Chat Box */}
        {activeTab === "Scoring" && !canEdit && (
          <View style={chatStyles.chatContainer}>
            <View style={chatStyles.chatHeader}>
              <Text style={chatStyles.chatHeaderTitle}>Live Match Commentary</Text>
              <View style={chatStyles.liveDot} />
            </View>

            <ScrollView
              ref={chatScrollViewRef}
              style={chatStyles.chatMessagesList}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              {chatMessages.filter(msg => msg.type !== "system").length === 0 ? (
                <Text style={chatStyles.emptyChatText}>
                  No commentary messages yet. Be the first to start!
                </Text>
              ) : (
                chatMessages
                  .filter(msg => msg.type !== "system")
                  .map((msg, idx) => {
                    const isMsgCommentator = msg.username === commentatorUsername;
                    return (
                      <View key={idx} style={[chatStyles.bubbleContainer, isMsgCommentator ? chatStyles.bubbleCommentatorAlign : chatStyles.bubbleSpectatorAlign]}>
                        <View style={[chatStyles.bubble, isMsgCommentator ? chatStyles.bubbleCommentator : chatStyles.bubbleSpectator]}>
                          <View style={chatStyles.bubbleHeader}>
                            <Text style={[chatStyles.bubbleUser, isMsgCommentator ? chatStyles.bubbleUserCommentator : chatStyles.bubbleUserSpectator]}>
                              {msg.username}
                            </Text>
                            <Text style={[chatStyles.bubbleTime, isMsgCommentator ? chatStyles.bubbleTimeCommentator : chatStyles.bubbleTimeSpectator]}>
                              {msg.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                          </View>
                          <Text style={[chatStyles.bubbleText, isMsgCommentator ? chatStyles.bubbleTextCommentator : chatStyles.bubbleTextSpectator]}>
                            {msg.message || msg.text}
                          </Text>
                        </View>
                      </View>
                    );
                  })
              )}
            </ScrollView>

            <View style={chatStyles.chatFooter}>
              {isCommentator ? (
                <View style={chatStyles.commentatorInputRow}>
                  <TextInput
                    style={chatStyles.commentatorInput}
                    value={chatInput}
                    onChangeText={setChatInput}
                    placeholder="Type official match commentary..."
                    placeholderTextColor="#9ca3af"
                  />
                  <TouchableOpacity
                    style={chatStyles.chatSendBtn}
                    onPress={() => {
                      if (!chatInput.trim()) return;
                      if (chatSocketRef.current && chatSocketRef.current.readyState === WebSocket.OPEN) {
                        chatSocketRef.current.send(
                          JSON.stringify({
                            message: chatInput,
                            username: commentatorUsername,
                          })
                        );
                        setChatInput("");
                      } else {
                        Alert.alert("Connection Lost", "Chat connection is lost. Reconnecting...");
                      }
                    }}
                  >
                    <Text style={chatStyles.chatSendBtnText}>Send</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={chatStyles.reactionContainer}>
                  <Text style={chatStyles.reactionLabel}>React to live action:</Text>
                  <View style={chatStyles.reactionRow}>
                    {["🔥", "❤️", "👏", "😮"].map((emoji) => (
                      <TouchableOpacity
                        key={emoji}
                        style={chatStyles.reactionBtn}
                        onPress={() => {
                          const currentUsername = user?.username || "Guest";
                          if (chatSocketRef.current && chatSocketRef.current.readyState === WebSocket.OPEN) {
                            chatSocketRef.current.send(
                              JSON.stringify({
                                message: emoji,
                                username: currentUsername,
                              })
                            );
                          } else {
                            Alert.alert("Connection Lost", "Chat connection is lost. Reconnecting...");
                          }
                        }}
                      >
                        <Text style={chatStyles.reactionEmoji}>{emoji}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Action Pad */}
        {activeTab === "Scoring" && mainModal && canEdit && (
          <View style={styles.actionPadContainer}>
            <View style={styles.actionPad}>
              <View style={[styles.grid5, (isWaiting || end_InningsModal || end_InningsAndSuperOverModal || playerSelectModal) && styles.disabledPad]}>
                {["1", "2", "3", "4", "6"].map((run) => (
                  <TouchableOpacity
                    key={run}
                    disabled={isWaiting}
                    style={styles.actionBtn}
                    onPress={() => {
                      setIsWaiting(true);
                      socketRef.current.send(
                        JSON.stringify(handleRuns(data, run, "run", data.batsmanId, data.bowlerId))
                      );
                    }}
                  >
                    <Text style={styles.actionBtnText}>{run}</Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity disabled={isWaiting} style={styles.actionBtn} onPress={() => handleExtraModal("legbye")}>
                  <Text style={styles.actionBtnText}>LB</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={isWaiting} style={styles.actionBtn} onPress={() => handleExtraModal("bye")}>
                  <Text style={styles.actionBtnText}>BYE</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={isWaiting} style={styles.actionBtn} onPress={() => handleExtraModal("wide")}>
                  <Text style={styles.actionBtnText}>WD</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={isWaiting} style={styles.actionBtn} onPress={() => handleExtraModal("noball")}>
                  <Text style={styles.actionBtnText}>NB</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isWaiting}
                  style={styles.actionBtn}
                  onPress={() => {
                    setIsWaiting(true);
                    socketRef.current.send(
                      JSON.stringify(handleRuns(data, "0", "run", data.batsmanId, data.bowlerId))
                    );
                  }}
                >
                  <Icon name="circle" size={24} color="#dc2626" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => openModal("moreModal")}>
                  <Text style={[styles.actionBtnText, {fontSize: 16}]}>MORE</Text>
                  {isSuperOverPending && <View style={styles.pulseDot} />}
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn}>
                  <Icon name="target" size={32} color="#dc2626" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn}>
                  <Icon name="camera" size={32} color="#dc2626" />
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isWaiting}
                  style={styles.actionBtn}
                  onPress={() => {
                    setIsWaiting(true);
                    socketRef.current.send(JSON.stringify(handleUndo(data)));
                  }}
                >
                  <Text style={[styles.actionBtnText, {fontSize: 16}]}>UNDO</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isWaiting}
                  style={styles.actionBtn}
                  onPress={handleOutModal}
                >
                  <Text style={[styles.actionBtnText, {fontSize: 16}]}>OUT</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Player Select Modal (in place layout) */}
        {activeTab === "Scoring" && playerSelectModal && (
          <View style={styles.actionPadContainer}>
            <View style={styles.actionPad}>
              <View style={styles.playerSelectContent}>
                {(() => {
                  const batters = isSuperOver && availableBatters.length > 0 ? availableBatters : data.firstInnings ? team1Players : team2Players;
                  const bowlers = isSuperOver && availableBowlers.length > 0 ? availableBowlers : data.firstInnings ? team2Players : team1Players;

                  return (
                    <>
                      <CustomPicker
                        value={strikerId}
                        onValueChange={setStrikerId}
                        items={batters}
                        placeholder={isSuperOver ? "Select Batsman 1 (Super Over)" : "Select Batsman 1"}
                      />
                      
                      <CustomPicker
                        value={nonStrikerId}
                        onValueChange={setNonStrikerId}
                        items={batters.filter(p => String(p.id) !== String(strikerId))}
                        placeholder="Select Batsman 2"
                      />

                      <CustomPicker
                        value={bowlerId}
                        onValueChange={setBowlerId}
                        items={bowlers}
                        placeholder="Select Bowler"
                      />

                      <TouchableOpacity
                        disabled={isWaiting}
                        style={[styles.startBtn, isWaiting && styles.disabledPad]}
                        onPress={handleStartMatch}
                      >
                        <Text style={styles.startBtnText}>{isSuperOver ? "Start Super Over" : "Start Match"}</Text>
                      </TouchableOpacity>
                    </>
                  );
                })()}
              </View>
            </View>
          </View>
        )}

        {/* Bowler Modal */}
        {activeTab === "Scoring" && bowlerModal && (
          <View style={styles.actionPadContainer}>
            <View style={styles.actionPad}>
              <View style={styles.playerSelectContent}>
                <CustomPicker
                  value={bowlerId}
                  onValueChange={setBowlerId}
                  items={availableBowlers.length > 0 ? availableBowlers : (data.firstInnings ? team2Players : team1Players)}
                  placeholder="Select Bowler"
                />
                <TouchableOpacity style={styles.startBtn} onPress={handleStartMatch}>
                  <Text style={styles.startBtnText}>Continue</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* End Innings Modal */}
        {activeTab === "Scoring" && end_InningsModal && (
          <View style={styles.actionPadContainer}>
            <View style={styles.actionPad}>
              <View style={styles.playerSelectContent}>
                <Text style={styles.endInningsTitle}>
                  {data.firstInnings ? "End of First Innings?" : "End Match?"}
                </Text>
                <TouchableOpacity
                  style={styles.startBtn}
                  onPress={() => {
                    if (!data.firstInnings) {
                      isEndingMatch.current = true;
                      setIsWaiting(true);
                    }
                    socketRef.current.send(JSON.stringify(handleEndInnings(data)));
                    openModal("mainModal");
                  }}
                >
                  <Text style={styles.startBtnText}>{data.firstInnings ? "End Innings" : "End Match"}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.startBtn}
                  onPress={() => {
                    setIsWaiting(true);
                    socketRef.current.send(JSON.stringify(handleUndo(data)));
                    setData((prev) => ({ ...prev, eventType: "" }));
                    openModal("mainModal");
                  }}
                >
                  <Text style={styles.startBtnText}>Undo Last Ball</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* End Innings And Super Over Modal */}
        {activeTab === "Scoring" && end_InningsAndSuperOverModal && (
          <View style={styles.actionPadContainer}>
            <View style={styles.actionPad}>
              <View style={styles.playerSelectContent}>
                {isSuperOverPending && !isSuperOver && (
                  <>
                    <Text style={styles.endInningsTitle}>⚡ Match Tied! Play Super Over?</Text>
                    <TouchableOpacity
                      disabled={isWaiting}
                      style={styles.startBtn}
                      onPress={() => {
                        isEndingMatch.current = true;
                        setIsWaiting(true);
                        socketRef.current.send(JSON.stringify(handleEndInnings(data)));
                        openModal("mainModal");
                      }}
                    >
                      <Text style={styles.startBtnText}>End Match</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={isWaiting}
                      style={styles.startBtn}
                      onPress={() => {
                        setIsWaiting(true);
                        socketRef.current.send(JSON.stringify({ ...data, eventType: "Super_Over", event: "0", comment: "", undo: false }));
                        setIsSuperOver(true);
                        setIsSuperOverPending(false);
                        setIsSuperOverInnings(1);
                        setStrikerId(null);
                        setNonStrikerId(null);
                        setBowlerId(null);
                        player1IdRef.current = null;
                        player2IdRef.current = null;
                        openModal("playerSelectModal");
                      }}
                    >
                      <Text style={styles.startBtnText}>⚡ Super Over</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={isWaiting}
                      style={styles.startBtn}
                      onPress={() => {
                        setIsWaiting(true);
                        socketRef.current.send(JSON.stringify(handleUndo(data)));
                        setData((prev) => ({ ...prev, eventType: "" }));
                        openModal("mainModal");
                      }}
                    >
                      <Text style={styles.startBtnText}>Undo Last Ball</Text>
                    </TouchableOpacity>
                  </>
                )}

                {isSuperOver && (
                  <>
                    <Text style={styles.endInningsTitle}>
                      {isSuperOverInnings === 1 ? "⚡ End Super Over Innings 1?" : "⚡ End Super Over — End Match?"}
                    </Text>
                    {isSuperOverInnings === 1 && (
                      <TouchableOpacity
                        disabled={isWaiting}
                        style={styles.startBtn}
                        onPress={() => {
                          const newBattingId = bowlingTeamId;
                          const newBowlingId = battingTeamId;
                          setBattingTeamId(newBattingId);
                          setBowlingTeamId(newBowlingId);
                          setIsSuperOverInnings(2);
                          setStrikerId(null);
                          setNonStrikerId(null);
                          setBowlerId(null);
                          player1IdRef.current = null;
                          player2IdRef.current = null;
                          fetchTeamPlayersForSuperOver(newBattingId);
                          setIsWaiting(true);
                          socketRef.current.send(
                            JSON.stringify({
                              ...data, eventType: "End_Innings", event: "0", comment: "", undo: false, superOver: true, firstInnings: true,
                            })
                          );
                          openModal("playerSelectModal");
                        }}
                      >
                        <Text style={styles.startBtnText}>End Super Over Innings</Text>
                      </TouchableOpacity>
                    )}
                    {isSuperOverInnings === 2 && (
                      <TouchableOpacity
                        disabled={isWaiting}
                        style={styles.startBtn}
                        onPress={() => {
                          isEndingMatch.current = true;
                          setIsWaiting(true);
                          socketRef.current.send(
                            JSON.stringify({
                              ...data, eventType: "End_Innings", event: "0", comment: "", undo: false, superOver: true, firstInnings: false,
                            })
                          );
                          openModal("mainModal");
                        }}
                      >
                        <Text style={styles.startBtnText}>End Match</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      disabled={isWaiting}
                      style={styles.startBtn}
                      onPress={() => {
                        setIsWaiting(true);
                        socketRef.current.send(JSON.stringify(handleUndo(data)));
                        setData((prev) => ({ ...prev, eventType: "" }));
                        openModal("mainModal");
                      }}
                    >
                      <Text style={styles.startBtnText}>Undo Last Ball</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Scorecard Tab */}
        {activeTab === 'Scorecard' && (
          <View style={styles.padding16}>
            <View style={styles.scorecardHeaderRow}>
              <Text style={styles.sectionTitle}>Match Scorecard</Text>
              <View style={styles.scorecardActionBtns}>
                <TouchableOpacity style={styles.pdfBtn} onPress={handleExportPdf}>
                  <Icon name="download" size={16} color="white" style={{ marginRight: 6 }} />
                  <Text style={styles.pdfBtnText}>PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.shareBtn} onPress={handleSharePdf}>
                  <Icon name="share-2" size={16} color="white" style={{ marginRight: 6 }} />
                  <Text style={styles.shareBtnText}>Share</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              <TouchableOpacity
                disabled={scorecardLoading}
                style={[styles.scorecardTabBtn, cardFor === 1 && styles.scorecardTabBtnActive]}
                onPress={() => fetchScorecard(1)}
              >
                <Text style={[styles.scorecardTabBtnText, cardFor === 1 && styles.scorecardTabBtnTextActive]}>
                  {team1Name}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={scorecardLoading}
                style={[styles.scorecardTabBtn, cardFor === 2 && styles.scorecardTabBtnActive]}
                onPress={() => fetchScorecard(2)}
              >
                <Text style={[styles.scorecardTabBtnText, cardFor === 2 && styles.scorecardTabBtnTextActive]}>
                  {team2Name}
                </Text>
              </TouchableOpacity>
            </View>
            {scorecardLoading ? (
              <ActivityIndicator color="#dc2626" size="large" />
            ) : (
              <>
                {/* Batting table */}
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 3 }]}>Batter</Text>
                    <Text style={styles.th}>R</Text>
                    <Text style={styles.th}>B</Text>
                    <Text style={styles.th}>4s</Text>
                    <Text style={styles.th}>6s</Text>
                    <Text style={styles.th}>SR</Text>
                  </View>
                  {team1Scorecard.batsmanScores?.map((player, index) => (
                    <View key={`batter-${player.id ?? player.playerId ?? player.name ?? index}-${index}`} style={styles.tableRow}>
                      <Text style={[styles.td, styles.tdText, { flex: 3 }]} numberOfLines={1}>{player.name}</Text>
                      <Text style={styles.td}>{player.runs}</Text>
                      <Text style={styles.td}>{player.balls}</Text>
                      <Text style={styles.td}>{player.fours}</Text>
                      <Text style={styles.td}>{player.sixes}</Text>
                      <Text style={styles.td}>{player.strikeRate?.toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Extras / Total / Overs summary */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 16 }}>
                  <View style={[styles.scorecardStat, { borderLeftColor: '#eab308' }]}>
                    <Text style={styles.scorecardStatLabel}>Extras</Text>
                    <Text style={styles.scorecardStatValue}>{team1Scorecard.extras ?? '-'}</Text>
                  </View>
                  <View style={[styles.scorecardStat, { backgroundColor: '#dc2626' }]}>
                    <Text style={[styles.scorecardStatLabel, { color: 'white' }]}>Total</Text>
                    <Text style={[styles.scorecardStatValue, { color: 'white', fontSize: 24 }]}>{team1Scorecard.totalRuns ?? '-'}</Text>
                  </View>
                  <View style={[styles.scorecardStat, { borderLeftColor: '#2563eb' }]}>
                    <Text style={styles.scorecardStatLabel}>Overs</Text>
                    <Text style={styles.scorecardStatValue}>{team1Scorecard.overs ?? '-'}.{team1Scorecard.balls ?? 0}</Text>
                  </View>
                </View>

                {/* Bowling table */}
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 3 }]}>Bowler</Text>
                    <Text style={styles.th}>O</Text>
                    <Text style={styles.th}>W</Text>
                    <Text style={styles.th}>EC</Text>
                    <Text style={styles.th}>RC</Text>
                  </View>
                  {team1Scorecard.bowlerScores?.map((player, index) => (
                    <View key={`bowler-${player.id ?? player.playerId ?? player.name ?? index}-${index}`} style={styles.tableRow}>
                      <Text style={[styles.td, styles.tdText, { flex: 3 }]} numberOfLines={1}>{player.name}</Text>
                      <Text style={styles.td}>{player.overs}.{player.ballsBowled}</Text>
                      <Text style={[styles.td, { color: '#dc2626', fontWeight: 'bold' }]}>{player.wickets}</Text>
                      <Text style={styles.td}>{player.economy?.toFixed(2)}</Text>
                      <Text style={styles.td}>{player.runsConceded}</Text>
                    </View>
                  ))}
                </View>

                {/* Fall of Wickets */}
                {team1Scorecard.fallOfWickets?.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.sectionTitle}>Fall of Wickets</Text>
                    <View style={styles.table}>
                      <View style={styles.tableHeader}>
                        <Text style={[styles.th, { flex: 2 }]}>Wicket</Text>
                        <Text style={[styles.th, { flex: 2 }]}>Score</Text>
                        <Text style={[styles.th, { flex: 3 }]}>Batsman</Text>
                        <Text style={[styles.th, { flex: 2 }]}>Over</Text>
                      </View>
                      {team1Scorecard.fallOfWickets.map((fow, index) => (
                        <View key={`fow-${index}`} style={styles.tableRow}>
                          <Text style={[styles.td, { flex: 2 }]}>{fow.wicketNumber ?? index + 1}</Text>
                          <Text style={[styles.td, { flex: 2, fontWeight: 'bold' }]}>{fow.score}</Text>
                          <Text style={[styles.td, styles.tdText, { flex: 3 }]} numberOfLines={1}>{fow.batsmanName || fow.playerName || '—'}</Text>
                          <Text style={[styles.td, { flex: 2 }]}>{fow.over ?? '—'}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Partnerships */}
                {team1Scorecard.partnerships?.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.sectionTitle}>Partnerships</Text>
                    <View style={styles.table}>
                      <View style={styles.tableHeader}>
                        <Text style={[styles.th, { flex: 4 }]}>Partners</Text>
                        <Text style={[styles.th, { flex: 2 }]}>Runs</Text>
                        <Text style={[styles.th, { flex: 2 }]}>Balls</Text>
                      </View>
                      {team1Scorecard.partnerships.map((p, index) => (
                        <View key={`partnership-${index}`} style={styles.tableRow}>
                          <Text style={[styles.td, styles.tdText, { flex: 4 }]} numberOfLines={1}>
                            {p.player1Name || '—'} & {p.player2Name || '—'}
                          </Text>
                          <Text style={[styles.td, { flex: 2, fontWeight: 'bold' }]}>{p.runs ?? '—'}</Text>
                          <Text style={[styles.td, { flex: 2 }]}>{p.balls ?? '—'}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {activeTab === "Summary" && <MatchSummary matchId={matchId} />}
        {activeTab === "Balls" && (
          <MatchBalls
            matchId={matchId}
            team1Name={team1Name}
            team2Name={team2Name}
            team1Id={team1Id}
            team2Id={team2Id}
          />
        )}

        {/* ── Media Tab ── */}
        {activeTab === "Media" && (
          <View style={styles.padding16}>
            <Text style={styles.sectionTitle}>Match Media</Text>
            {mediaLoading ? (
              <ActivityIndicator size="large" color="#dc2626" style={{ marginTop: 32 }} />
            ) : matchMedia.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>📷</Text>
                <Text style={styles.emptyText}>No media uploaded for this match yet.</Text>
              </View>
            ) : (
              <View style={styles.mediaGrid}>
                {matchMedia.map((media) => {
                  const isFav = favMediaIds.has(media.id);
                  return (
                    <View key={String(media.id)} style={styles.mediaGridItem}>
                      <Image
                        source={{ uri: media.url }}
                        style={styles.mediaGridImage}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        style={styles.mediaHeartBtn}
                        onPress={() => toggleFav(media.id)}
                      >
                        <Icon
                          name="heart"
                          size={18}
                          color={isFav ? '#ef4444' : '#d1d5db'}
                        />
                      </TouchableOpacity>
                      {media.comment ? (
                        <View style={styles.mediaCaptionWrap}>
                          <Text style={styles.mediaCaption} numberOfLines={2}>{media.comment}</Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ── Favourites Tab ── */}
        {activeTab === "Favourites" && (
          <View style={styles.padding16}>
            <Text style={styles.sectionTitle}>My Favourite Media</Text>
            {favLoading ? (
              <ActivityIndicator size="large" color="#dc2626" style={{ marginTop: 32 }} />
            ) : accountFavMedia.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>🤍</Text>
                <Text style={styles.emptyText}>No favourites yet. Tap ❤️ on match media to save clips here!</Text>
              </View>
            ) : (
              <View style={styles.mediaGrid}>
                {accountFavMedia.map((media) => (
                  <View key={String(media.id)} style={styles.mediaGridItem}>
                    <Image
                      source={{ uri: media.url }}
                      style={styles.mediaGridImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.mediaHeartBtn}
                      onPress={() => {
                        // Optimistically remove from favourites list
                        setAccountFavMedia(prev => prev.filter(m => m.id !== media.id));
                        toggleFavouriteMedia(user?.id, media.id, matchId).catch(() =>
                          fetchAccountFavs()
                        );
                      }}
                    >
                      <Icon name="heart" size={18} color="#ef4444" />
                    </TouchableOpacity>
                    {media.comment ? (
                      <View style={styles.mediaCaptionWrap}>
                        <Text style={styles.mediaCaption} numberOfLines={2}>{media.comment}</Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
        {activeTab === 'Info' && (
          <View style={styles.padding16}>
            <Text style={styles.sectionTitle}>Match Information</Text>
            <View style={styles.table}>
              {[
                { label: '🆔 Match ID', value: String(matchId) },
                { label: '📊 Status', value: status },
                { label: '⚔️ Teams', value: `${team1Name} vs ${team2Name}` },
                { label: '🏏 Innings', value: data.firstInnings ? 'First Innings' : 'Second Innings' },
                { label: '📝 Scorer', value: scorerId || 'N/A' },
                { label: '📸 Media Scorer', value: mediaScorerUsername || 'N/A' },
              ].map(({ label, value }, i) => (
                <View key={i} style={styles.tableRow}>
                  <Text style={[styles.td, styles.tdText, { fontWeight: 'bold', flex: 2 }]}>{label}</Text>
                  <Text style={[styles.td, styles.tdText, { flex: 3 }]}>{value}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

      </ScrollView>

      {/* Popups */}
      {extraModal && (
        <Extras
          mainModal={(val) => (val ? openModal("mainModal") : null)}
          extraType={data.extraType}
          setExtraModal={(val) => !val && openModal("mainModal")}
          setData={setData}
          socket={socketRef.current}
          setIsWaiting={setIsWaiting}
          onNbRoTransition={(customRuns) => {
            setIsNoballs(true);
            setData((prev) => ({
              ...prev,
              runsOnThisBall: Number(customRuns) || 0,
            }));
            openModal("outModal");
          }}
        />
      )}

      {outModal && (
        <Out
          mainModal={(val) => (val ? openModal("mainModal") : null)}
          outModal={(val) => !val && openModal("mainModal")}
          setData={setData}
          socket={socketRef.current}
          strikerId={strikerId}
          nonStrikerId={nonStrikerId}
          team1Players={team1Players}
          team2Players={team2Players}
          battingTeamId={battingTeamId}
          team1Id={team1Id}
          team2Id={team2Id}
          setIsWaiting={setIsWaiting}
          availableBatters={availableBatters}
          availableBowlers={availableBowlers}
          isDoubleWicket={isDoubleWicket}
          isNoballs={isNoballs}
        />
      )}

      {moreModal && (
        <MoreModal
          onClose={() => openModal("mainModal")}
          onPenalty={handlePenalty}
          onDLS={handleDLS}
          onSuperOver={handleSuperOver}
          onSubstitute={() => openModal("subModal")}
          isSuperOverPending={isSuperOverPending}
          isSecondInnings={!data.firstInnings}
        />
      )}

      {subModal && (
        <SubstituteModal
          matchId={matchId}
          inningsId={data.inningsId}
          team1Id={team1Id}
          team2Id={team2Id}
          team1Name={team1Name}
          team2Name={team2Name}
          battingTeamId={battingTeamId}
          strikerId={strikerId}
          nonStrikerId={nonStrikerId}
          bowlerId={bowlerId}
          availableBatters={availableBatters}
          availableBowlers={availableBowlers}
          onClose={() => openModal("mainModal")}
          onSuccess={(newData) => {
            if (newData) {
              setData(newData);
            }
            openModal("mainModal");
            Alert.alert("Success", "Player substituted successfully.");
          }}
        />
      )}

      {favPlayerModal && (
        <FavouritePlayerModal
          matchId={matchId}
          team1Id={team1Id}
          team2Id={team2Id}
          team1Name={team1Name}
          team2Name={team2Name}
          team1Players={team1Players}
          team2Players={team2Players}
          onClose={() => {
            closeAllModals();
            setActiveTab("Summary");
          }}
        />
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },

  // ── Header ──────────────────────────────────────────────────────
  header: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    height: 64,
    paddingHorizontal: 16,
  },
  headerBtn: { padding: 8 },
  headerTitle: { color: 'white', fontSize: 22, fontWeight: '600', marginLeft: 8 },
  headerBtnRight: { marginLeft: 'auto', padding: 8 },
  content: { flex: 1, backgroundColor: 'white' },

  // ── Nav tabs ─────────────────────────────────────────────────────
  navScroll: { paddingHorizontal: 8, marginTop: 16, marginBottom: 4 },
  navBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
    minWidth: 80,
  },
  navBtnActive: { backgroundColor: '#dc2626', borderBottomWidth: 3, borderBottomColor: 'white' },
  navBtnText: { fontWeight: '600', color: 'white', fontSize: 16 },
  navBtnTextActive: { color: 'white', fontWeight: '900' },

  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 8 },
  padding16: { paddingHorizontal: 16, paddingBottom: 16 },

  // ── Scoring display ──────────────────────────────────────────────
  teamTitle: { fontSize: 28, fontWeight: '600', color: '#dc2626' },
  inningsText: { fontSize: 20, fontWeight: '600', marginTop: 8, color: '#111827' },
  scoreText: { fontSize: 32, fontWeight: '600', marginTop: 8, color: '#111827' },
  targetText: { fontSize: 14, fontWeight: '600', color: '#2563eb', marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 8 },
  statsText: { fontSize: 18, fontWeight: '600', color: '#111827' },
  marginTop: { marginTop: 8 },
  sectionTitle: { fontSize: 22, fontWeight: '600', color: '#dc2626', marginBottom: 8, marginTop: 16 },

  // ── Tables ───────────────────────────────────────────────────────
  table: { width: '100%', borderWidth: 1, borderColor: '#6b7280', borderRadius: 4, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#e5e7eb', borderBottomWidth: 1, borderColor: '#6b7280' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#e5e7eb', alignItems: 'center', backgroundColor: 'white' },
  th: { flex: 1, paddingVertical: 10, paddingHorizontal: 4, fontWeight: 'bold', textAlign: 'center', fontSize: 13 },
  td: { flex: 1, paddingVertical: 10, paddingHorizontal: 4, textAlign: 'center', fontSize: 12, color: '#374151' },
  tdText: { textAlign: 'left', fontSize: 13 },

  // ── Ball timeline ─────────────────────────────────────────────────
  ballsTimeline: { paddingVertical: 8 },
  ballsContainer: { flexDirection: 'row', paddingHorizontal: 16, gap: 8 },
  ballWrapper: { position: 'relative' },
  cameraIconWrapper: {
    position: 'absolute', top: -4, right: -4, zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, padding: 2,
  },
  ballCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  ballText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

  // ── Action pad — matches web h-20 grid buttons ───────────────────
  actionPadContainer: { marginTop: 12, paddingHorizontal: 0, marginBottom: 24 },
  actionPad: { backgroundColor: '#dc2626', padding: 12 },
  grid5: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  disabledPad: { opacity: 0.5, pointerEvents: 'none' },
  actionBtn: {
    backgroundColor: 'white',
    width: '18%',
    height: 72,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  actionBtnText: { color: '#dc2626', fontSize: 22, fontWeight: 'bold' },
  pulseDot: {
    position: 'absolute', top: -4, right: -4,
    width: 12, height: 12, backgroundColor: '#facc15', borderRadius: 6,
  },

  // ── Player select / modal panels ─────────────────────────────────
  actionPadPanel: { backgroundColor: '#dc2626', padding: 12, minHeight: 320 },
  playerSelectContent: { gap: 12, marginTop: 20 },
  startBtn: { backgroundColor: 'white', padding: 12, borderRadius: 8, alignItems: 'center', height: 48 },
  startBtnText: { color: '#dc2626', fontSize: 20, fontWeight: 'bold' },
  endInningsTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 12 },

  // ── Custom Picker ─────────────────────────────────────────────────
  pickerButton: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 72,
  },
  pickerText: { color: '#dc2626', fontSize: 20, fontWeight: '600', flex: 1 },
  pickerPlaceholder: { color: '#9ca3af', fontSize: 20, flex: 1 },
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  pickerModalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pickerModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827' },
  pickerOption: { paddingVertical: 14, borderBottomWidth: 1, borderColor: '#e5e7eb', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerOptionText: { fontSize: 16, color: '#374151' },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },

  // ── Scorecard ─────────────────────────────────────────────────────
  scorecardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 8 },
  scorecardActionBtns: { flexDirection: 'row', gap: 8 },
  pdfBtn: { backgroundColor: '#1e293b', flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  pdfBtnText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  shareBtn: { backgroundColor: '#2563eb', flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  shareBtnText: { color: 'white', fontWeight: 'bold', fontSize: 12 },

  scorecardTabBtn: {
    flex: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8,
    backgroundColor: 'white', borderWidth: 2, borderColor: '#dc2626', alignItems: 'center',
  },
  scorecardTabBtnActive: { backgroundColor: '#dc2626' },
  scorecardTabBtnText: { fontWeight: '600', color: '#dc2626', fontSize: 14 },
  scorecardTabBtnTextActive: { color: 'white' },
  scorecardStat: {
    flex: 1, padding: 12, borderRadius: 8, backgroundColor: 'white',
    borderLeftWidth: 4, borderLeftColor: '#e5e7eb',
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08,
  },
  scorecardStatLabel: { fontSize: 11, color: '#6b7280', fontWeight: '700', textTransform: 'uppercase' },
  scorecardStatValue: { fontSize: 20, fontWeight: '900', color: '#111827', marginTop: 4 },

  // ── Media Grid ────────────────────────────────────────────────────
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mediaGridItem: {
    width: '47%',
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  mediaGridImage: { width: '100%', height: 140 },
  mediaHeartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 20,
    padding: 7,
    elevation: 3,
  },
  mediaCaptionWrap: { padding: 8 },
  mediaCaption: { fontSize: 12, color: '#374151' },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 10 },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
});

const chatStyles = StyleSheet.create({
  chatContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    height: 380,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
  chatHeader: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ef4444',
  },
  chatHeaderTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
  },
  chatMessagesList: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  emptyChatText: {
    textAlign: 'center',
    color: '#9ca3af',
    marginTop: 64,
    fontStyle: 'italic',
    fontSize: 14,
  },
  bubbleContainer: {
    width: '100%',
    marginVertical: 4,
    flexDirection: 'row',
  },
  bubbleSpectatorAlign: {
    justifyContent: 'flex-start',
  },
  bubbleCommentatorAlign: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleSpectator: {
    backgroundColor: '#f3f4f6',
    borderTopLeftRadius: 0,
  },
  bubbleCommentator: {
    backgroundColor: '#dc2626',
    borderTopRightRadius: 0,
    borderLeftWidth: 4,
    borderLeftColor: '#991b1b',
  },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
    gap: 8,
  },
  bubbleUser: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  bubbleUserSpectator: {
    color: '#4b5563',
  },
  bubbleUserCommentator: {
    color: '#fee2e2',
  },
  bubbleTime: {
    fontSize: 8,
  },
  bubbleTimeSpectator: {
    color: '#9ca3af',
  },
  bubbleTimeCommentator: {
    color: '#fca5a5',
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  bubbleTextSpectator: {
    color: '#1f2937',
  },
  bubbleTextCommentator: {
    color: '#ffffff',
  },
  chatFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f9fafb',
  },
  commentatorInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  commentatorInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1f2937',
  },
  chatSendBtn: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
  },
  chatSendBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  reactionContainer: {
    alignItems: 'center',
    gap: 6,
  },
  reactionLabel: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '600',
  },
  reactionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  reactionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
  reactionEmoji: {
    fontSize: 20,
  },
});
