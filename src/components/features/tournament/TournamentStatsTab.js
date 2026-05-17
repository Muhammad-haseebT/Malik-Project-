import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from "react-native";
import Icon from 'react-native-vector-icons/Feather';
import AsyncStorage from "@react-native-async-storage/async-storage";
import LoadingSpinner from "../../common/LoadingSpinner";
import {
  getTournamentStats,
  getTopVotedPlayers,
  getTopStatPlayers,
  setManOfTournament,
  setManOfTournamentRanked,
} from "../../../api/statsApi";

export default function TournamentStatsTab({ tournamentId }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadStats = async () => {
    try {
      setLoading(true);
      setStats(await getTournamentStats(tournamentId));
    } catch {
      setError("Failed to load stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem("account").then(res => {
      if (res) {
        const account = JSON.parse(res);
        setIsAdmin(account?.role?.toUpperCase() === "ADMIN");
      }
    });
  }, []);

  useEffect(() => {
    if (!tournamentId) return;
    loadStats();
  }, [tournamentId]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <LoadingSpinner size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!stats) {
    return (
      <View style={styles.emptyCard}>
        <Icon name="award" size={64} color="#d1d5db" style={{ marginBottom: 16 }} />
        <Text style={styles.emptyTitle}>No Stats Yet</Text>
      </View>
    );
  }

  const motProps = {
    winners: stats.manOfTournament || [],
    favouritePlayer: stats.favouritePlayer,
    tournamentId,
    isAdmin,
    onUpdated: loadStats,
  };

  switch (stats.sport.toLowerCase()) {
    case "futsal":
      return <FutsalStats stats={stats} motProps={motProps} />;
    case "volleyball":
      return <VolleyballStats stats={stats} motProps={motProps} />;
    case "badminton":
      return <BadmintonStats stats={stats} motProps={motProps} />;
    case "table tennis":
    case "tabletennis":
      return <TableTennisStats stats={stats} motProps={motProps} />;
    case "ludo":
      return <LudoStats stats={stats} motProps={motProps} />;
    case "chess":
      return <ChessStats stats={stats} motProps={motProps} />;
    default:
      return <CricketStats stats={stats} motProps={motProps} />;
  }
}

// ── Cricket ──────────────────────────────────────────────────────
function CricketStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Best Batsman" icon={<Icon name="trending-up" size={20} color="#ef4444" />} name={stats.bestBatsman?.playerName} detail={stats.bestBatsman?.reason} />
        <AwardCard title="Best Bowler" icon={<Icon name="target" size={20} color="#ef4444" />} name={stats.bestBowler?.playerName} detail={stats.bestBowler?.reason} />
        <AwardCard title="Best Fielder" icon={<Icon name="award" size={20} color="#ef4444" />} name={stats.bestFielder?.playerName} detail={stats.bestFielder?.reason} />
      </View>
      {stats.topRunScorers?.length > 0 && (
        <Leaderboard
          title="Top Batsmen"
          icon={<Icon name="trending-up" size={20} color="white" />}
          columns={["Runs", "Balls", "4s", "6s", "POM"]}
          rows={stats.topRunScorers.map((p) => ({
            name: p.playerName,
            cols: [p.runs, p.ballsFaced, p.fours, p.sixes, p.playerOfMatchCount || 0],
          }))}
        />
      )}
      {stats.topBowlers?.length > 0 && (
        <Leaderboard
          title="Top Bowlers"
          icon={<Icon name="target" size={20} color="white" />}
          columns={["Wkts", "Runs", "Balls", "Eco", "POM"]}
          rows={stats.topBowlers.map((p) => ({
            name: p.playerName,
            cols: [p.wickets, p.runsConceded ?? 0, p.ballsBowled, p.economy != null ? Number(p.economy).toFixed(2) : "—", p.playerOfMatchCount || 0],
          }))}
        />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Futsal ───────────────────────────────────────────────────────
function FutsalStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Top Scorer" icon="⚽" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="emerald" />
        <AwardCard title="Top Assist" icon="🤝" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="blue" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Top Scorers" icon={<Text style={styles.emojiIcon}>⚽</Text>} accentColor="emerald" columns={["Goals", "Assists", "G+A", "🟨", "🟥"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists, (p.goals || 0) + (p.assists || 0), p.yellowCards || 0, p.redCards || 0] }))} />
      )}
      {stats.topAssisters?.length > 0 && (
        <Leaderboard title="Top Assisters" icon={<Text style={styles.emojiIcon}>🤝</Text>} accentColor="blue" columns={["Assists", "Goals", "G+A"]} highlightCol={0} rows={stats.topAssisters.map((p) => ({ name: p.playerName, cols: [p.assists, p.goals, (p.goals || 0) + (p.assists || 0)] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Volleyball ───────────────────────────────────────────────────
function VolleyballStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Top Scorer" icon="🏐" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="blue" />
        <AwardCard title="Best Server" icon="🎯" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="purple" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Top Point Scorers" icon={<Text style={styles.emojiIcon}>🏐</Text>} accentColor="blue" columns={["Points", "Aces", "Blocks"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists, p.futsalFouls || 0] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Badminton ────────────────────────────────────────────────────
function BadmintonStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Top Scorer" icon="🏸" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="violet" />
        <AwardCard title="Top Attacker" icon="💥" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="orange" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Top Scorers" icon={<Text style={styles.emojiIcon}>🏸</Text>} accentColor="violet" columns={["Points", "Smashes+Aces", "Faults"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists, p.futsalFouls || 0] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Table Tennis ─────────────────────────────────────────────────
function TableTennisStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Top Scorer" icon="🏓" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="blue" />
        <AwardCard title="Top Attacker" icon="💥" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="orange" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Top Scorers" icon={<Text style={styles.emojiIcon}>🏓</Text>} accentColor="blue" columns={["Points", "Smashes+Aces", "Faults"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists, p.futsalFouls || 0] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Ludo ─────────────────────────────────────────────────────────
function LudoStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Top Home Runs" icon="🏠" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="amber" />
        <AwardCard title="Top Captures" icon="⚔️" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="red" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Top Players" icon={<Text style={styles.emojiIcon}>🎲</Text>} accentColor="amber" columns={["Home Runs", "Captures"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Chess ─────────────────────────────────────────────────────────
function ChessStats({ stats, motProps }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ManOfTournament {...motProps} color="slate" />
      <FavouritePlayerCard {...motProps} />
      <View style={styles.gridRow}>
        <AwardCard title="Most Wins" icon="👑" name={stats.topScorer?.playerName} detail={stats.topScorer?.reason} color="slate" />
        <AwardCard title="Most Checks" icon="⚔️" name={stats.topAssist?.playerName} detail={stats.topAssist?.reason} color="gray" />
      </View>
      {stats.topGoalScorers?.length > 0 && (
        <Leaderboard title="Leaderboard" icon={<Text style={styles.emojiIcon}>♟️</Text>} accentColor="slate" columns={["Wins", "Checks", "POM"]} highlightCol={0} rows={stats.topGoalScorers.map((p) => ({ name: p.playerName, cols: [p.goals, p.assists, p.playerOfMatchCount || 0] }))} />
      )}
      <PomList awards={stats.allAwards} />
    </ScrollView>
  );
}

// ── Shared components ─────────────────────────────────────────────

function ManOfTournament({ winners, tournamentId, isAdmin, onUpdated }) {
  const [editingRank, setEditingRank] = useState(null); // 1, 2, or 3
  const [candidates, setCandidates] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const slots = [winners[0] || null, winners[1] || null, winners[2] || null];
  const medals = ["🥇", "🥈", "🥉"];

  const openEdit = async (rank) => {
    setEditingRank(rank);
    setErr("");
    setSelectedId(null);
    setLoadingCandidates(true);
    try {
      const data = await getTopStatPlayers(tournamentId);
      const unique = data.filter((c, idx, arr) => arr.findIndex((x) => x.playerId === c.playerId) === idx);
      setCandidates(unique);
    } catch {
      setErr("Failed to load players");
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await setManOfTournamentRanked(tournamentId, selectedId, editingRank);
      setEditingRank(null);
      onUpdated();
    } catch {
      setErr("Failed to save, please try again");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <View style={[styles.motmCard, { backgroundColor: '#eab308' }]}>
        <View style={styles.motmHeader}>
          <Icon name="award" size={32} color="white" />
          <Text style={styles.motmTitle}>Men of the Tournament</Text>
        </View>
        <View style={styles.motmContent}>
          <Text style={styles.motmName}>{slots[0]?.playerName || "TBD"}</Text>
          {isAdmin && (
            <TouchableOpacity onPress={() => openEdit(1)} style={styles.editBtn}>
              <Icon name="edit-2" size={16} color="white" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Edit Modal */}
      <Modal visible={editingRank !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Man of Tournament</Text>
              <TouchableOpacity onPress={() => setEditingRank(null)}>
                <Icon name="x" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            
            {err ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorBoxText}>{err}</Text>
              </View>
            ) : null}

            {loadingCandidates ? (
              <View style={styles.modalLoading}>
                <Text style={styles.modalLoadingText}>Loading players...</Text>
              </View>
            ) : candidates.length === 0 ? (
              <View style={styles.modalLoading}>
                <Text style={styles.modalLoadingText}>No votes found</Text>
              </View>
            ) : (
              <ScrollView style={styles.candidateList}>
                {candidates.map((c, i) => {
                  const isSelected = selectedId === c.playerId;
                  return (
                    <TouchableOpacity
                      key={c.playerId}
                      onPress={() => setSelectedId(c.playerId)}
                      style={[
                        styles.candidateItem,
                        isSelected && styles.candidateItemSelected
                      ]}
                    >
                      <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <Text style={styles.medalIcon}>{medals[i] || "🏅"}</Text>
                      <Text style={styles.candidateName}>{c.playerName || `Player #${c.playerId}`}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <TouchableOpacity
              disabled={!selectedId || saving}
              onPress={handleSave}
              style={[styles.saveBtn, (!selectedId || saving) && styles.saveBtnDisabled]}
            >
              <Icon name="check" size={20} color="white" />
              <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Confirm & Save"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

function FavouritePlayerCard({ favouritePlayer, tournamentId, isAdmin, onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const openEdit = async () => {
    setEditing(true);
    setErr("");
    setSelectedId(null);
    setLoadingCandidates(true);
    try {
      setCandidates(await getTopVotedPlayers(tournamentId));
    } catch {
      setErr("Failed to load players");
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await setManOfTournament(tournamentId, selectedId);
      setEditing(false);
      onUpdated();
    } catch {
      setErr("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <View style={[styles.motmCard, { backgroundColor: '#6366f1' }]}>
        <View style={styles.motmHeaderLine}>
          <View style={styles.motmHeaderLeft}>
            <Icon name="heart" size={24} color="white" />
            <Text style={[styles.motmTitle, { fontSize: 16, marginLeft: 8 }]}>Favourite Player</Text>
          </View>
          {isAdmin && (
            <TouchableOpacity onPress={openEdit} style={styles.editBtn}>
              <Icon name="edit-2" size={16} color="white" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.motmName}>{favouritePlayer?.playerName || "TBD"}</Text>
        {favouritePlayer?.reason && (
          <Text style={styles.motmSubtitle}>{favouritePlayer.reason}</Text>
        )}
      </View>

      {editing && (
        <Modal visible transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Favourite Player</Text>
                <TouchableOpacity onPress={() => setEditing(false)}>
                  <Icon name="x" size={24} color="#1f2937" />
                </TouchableOpacity>
              </View>
              
              {err ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorBoxText}>{err}</Text>
                </View>
              ) : null}

              {loadingCandidates ? (
                <View style={styles.modalLoading}>
                  <Text style={styles.modalLoadingText}>Loading...</Text>
                </View>
              ) : (
                <ScrollView style={styles.candidateList}>
                  {candidates.map((c, i) => {
                    const isSelected = selectedId === c.playerId;
                    return (
                      <TouchableOpacity
                        key={c.playerId}
                        onPress={() => setSelectedId(c.playerId)}
                        style={[
                          styles.candidateItem,
                          isSelected && { backgroundColor: '#eef2ff', borderColor: '#6366f1' }
                        ]}
                      >
                        <View style={styles.candidateItemLeft}>
                          <View style={[styles.radioOuter, isSelected && { borderColor: '#6366f1', backgroundColor: '#6366f1' }]}>
                            {isSelected && <View style={styles.radioInner} />}
                          </View>
                          <Text style={styles.candidateName}>{c.playerName}</Text>
                          <Text style={styles.candidateRank}>#{i + 1}</Text>
                        </View>
                        <View style={styles.voteBadge}>
                          <Text style={styles.voteBadgeText}>{c.votes} votes</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              <TouchableOpacity
                disabled={!selectedId || saving}
                onPress={handleSave}
                style={[styles.saveBtn, { backgroundColor: '#6366f1' }, (!selectedId || saving) && styles.saveBtnDisabled]}
              >
                <Icon name="check" size={20} color="white" />
                <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Confirm & Save"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

function AwardCard({ title, icon, name, detail, color = "red" }) {
  const colors = {
    red: "#ef4444",
    emerald: "#10b981",
    blue: "#3b82f6",
    purple: "#a855f7",
    violet: "#8b5cf6",
    orange: "#f97316",
    amber: "#f59e0b",
    slate: "#475569",
    gray: "#6b7280",
  };
  const iconColor = colors[color] || colors.red;

  return (
    <View style={styles.awardCard}>
      <View style={styles.awardHeader}>
        {typeof icon === "string" ? (
          <Text style={styles.emojiIconSmall}>{icon}</Text>
        ) : (
          icon
        )}
        <Text style={[styles.awardTitle, { color: iconColor }]}>{title}</Text>
      </View>
      <Text style={styles.awardName}>{name || "TBD"}</Text>
      {detail && <Text style={styles.awardDetail}>{detail}</Text>}
    </View>
  );
}

function Leaderboard({ title, icon, columns, rows, accentColor = "red", highlightCol = 0 }) {
  const colors = {
    red: "#ef4444",
    emerald: "#10b981",
    blue: "#3b82f6",
    purple: "#a855f7",
    violet: "#8b5cf6",
    orange: "#f97316",
    amber: "#f59e0b",
    slate: "#475569",
    gray: "#6b7280",
  };
  const headerBg = colors[accentColor] || colors.red;

  return (
    <View style={styles.leaderboardCard}>
      <View style={[styles.leaderboardHeader, { backgroundColor: headerBg }]}>
        {typeof icon === "string" ? <Text style={styles.emojiIconMedium}>{icon}</Text> : icon}
        <Text style={styles.leaderboardTitle}>{title}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.th, { width: 50 }]}>Rank</Text>
            <Text style={[styles.th, { width: 120 }]}>Player</Text>
            {columns.map((c, i) => (
              <Text key={i} style={[styles.th, { width: 60, textAlign: 'center' }]}>{c}</Text>
            ))}
          </View>
          {rows.map((row, i) => (
            <View key={i} style={[styles.tableRow, i % 2 === 0 && styles.tableRowEven]}>
              <View style={[styles.td, { width: 50 }]}>
                <RankBadge rank={i + 1} />
              </View>
              <Text style={[styles.td, styles.playerName, { width: 120 }]} numberOfLines={1}>
                {row.name}
              </Text>
              {row.cols.map((v, j) => (
                <Text
                  key={j}
                  style={[
                    styles.td,
                    { width: 60, textAlign: 'center' },
                    j === highlightCol ? [styles.highlightValue, { color: headerBg }] : styles.secondaryValue
                  ]}
                >
                  {v}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function PomList({ awards }) {
  if (!awards?.length) return null;
  return (
    <View style={styles.leaderboardCard}>
      <View style={[styles.leaderboardHeader, { backgroundColor: '#f59e0b' }]}>
        <Icon name="award" size={20} color="white" />
        <Text style={styles.leaderboardTitle}>Player of the Match Awards</Text>
      </View>
      {awards.map((a, i) => (
        <View key={i} style={[styles.pomRow, i !== awards.length - 1 && styles.pomRowBorder]}>
          <Text style={styles.pomName}>{a.playerName}</Text>
          <Text style={styles.pomReason}>{a.reason}</Text>
        </View>
      ))}
    </View>
  );
}

function RankBadge({ rank }) {
  const getBadgeStyle = (rank) => {
    switch (rank) {
      case 1:
        return { backgroundColor: '#facc15' }; // yellow-400
      case 2:
        return { backgroundColor: '#d1d5db' }; // gray-300
      case 3:
        return { backgroundColor: '#fb923c' }; // orange-400
      default:
        return { backgroundColor: '#e5e7eb' }; // gray-200
    }
  };

  const textColor = rank <= 3 ? 'white' : '#374151';

  return (
    <View style={[styles.rankBadge, getBadgeStyle(rank)]}>
      <Text style={[styles.rankBadgeText, { color: textColor }]}>{rank}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    margin: 16,
  },
  errorText: {
    color: '#b91c1c',
  },
  emptyCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    margin: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
  },
  motmCard: {
    borderRadius: 8,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  motmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  motmHeaderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  motmHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  motmTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  motmContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  motmName: {
    fontSize: 30,
    fontWeight: 'bold',
    color: 'white',
  },
  motmSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  editBtnText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  awardCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  awardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  awardTitle: {
    fontWeight: '600',
    fontSize: 14,
  },
  awardName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  awardDetail: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 4,
  },
  emojiIcon: {
    fontSize: 20,
  },
  emojiIconSmall: {
    fontSize: 16,
  },
  emojiIconMedium: {
    fontSize: 20,
    marginRight: 8,
  },
  leaderboardCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  leaderboardHeader: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leaderboardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  table: {
    minWidth: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  tableRowEven: {
    backgroundColor: '#f9fafb',
  },
  th: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  td: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  playerName: {
    fontWeight: '600',
    color: '#1f2937',
    fontSize: 14,
  },
  highlightValue: {
    fontWeight: 'bold',
  },
  secondaryValue: {
    color: '#4b5563',
  },
  pomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  pomRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pomName: {
    fontWeight: '600',
    color: '#1f2937',
  },
  pomReason: {
    fontSize: 12,
    color: '#9ca3af',
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  errorBoxText: {
    color: '#ef4444',
    textAlign: 'center',
    fontSize: 14,
  },
  modalLoading: {
    padding: 24,
    alignItems: 'center',
  },
  modalLoadingText: {
    color: '#6b7280',
  },
  candidateList: {
    marginBottom: 16,
  },
  candidateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  candidateItemSelected: {
    backgroundColor: '#fefce8',
    borderColor: '#eab308',
  },
  candidateItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioOuterSelected: {
    borderColor: '#eab308',
    backgroundColor: '#eab308',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'white',
  },
  medalIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  candidateName: {
    fontWeight: '600',
    color: '#1f2937',
    fontSize: 16,
  },
  candidateRank: {
    fontSize: 12,
    color: '#9ca3af',
    marginLeft: 8,
  },
  voteBadge: {
    backgroundColor: '#e0e7ff', // indigo-100
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  voteBadgeText: {
    color: '#4f46e5', // indigo-600
    fontSize: 12,
    fontWeight: 'bold',
  },
  saveBtn: {
    backgroundColor: '#eab308', // yellow-500
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
