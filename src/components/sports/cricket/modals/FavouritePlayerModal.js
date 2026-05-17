import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  submitVote,
  getVoteResults,
  checkVoted,
} from "../../../../api/matchApi";
import { getPlayersByTeamId } from "../../../../api/teamApi";

const playerName = player => player?.name || player?.playerName || 'Player';

export default function FavouritePlayerModal({
  matchId,
  team1Id,
  team2Id,
  team1Name,
  team2Name,
  team1Players = [],
  team2Players = [],
  onClose,
}) {
  const [team1FallbackPlayers, setTeam1FallbackPlayers] = useState([]);
  const [team2FallbackPlayers, setTeam2FallbackPlayers] = useState([]);
  const [voted, setVoted] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [accountId, setAccountId] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const accountStr = await AsyncStorage.getItem("account");
        let id = null;
        if (accountStr) {
          const account = JSON.parse(accountStr);
          id = account.id;
          setAccountId(id);
        }

        const hasVoted = await checkVoted(matchId, id);
        console.log(hasVoted);
        setVoted(hasVoted); 
        if (hasVoted) {
          const res = await getVoteResults(matchId);
          setResults(res);
        }
      } catch (e) {
        setVoted(false);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [matchId]);

  useEffect(() => {
    const loadPlayers = async () => {
      if ((team1Players?.length || 0) > 0 || (team2Players?.length || 0) > 0) {
        return;
      }
      try {
        const [first, second] = await Promise.all([
          team1Id ? getPlayersByTeamId(team1Id) : Promise.resolve([]),
          team2Id ? getPlayersByTeamId(team2Id) : Promise.resolve([]),
        ]);
        setTeam1FallbackPlayers(first || []);
        setTeam2FallbackPlayers(second || []);
      } catch (e) {
        setTeam1FallbackPlayers([]);
        setTeam2FallbackPlayers([]);
      }
    };
    loadPlayers();
  }, [team1Id, team1Players, team2Id, team2Players]);

  const handleVote = async (playerId) => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await submitVote(matchId, accountId, playerId, feedback || null);
      setVoted(true);
      const res = await getVoteResults(matchId);
      setResults(res);
    } catch (e) {
      setError(e.response?.data || "Vote submit nahi hua");
    } finally {
      setSubmitting(false);
    }
  };

  const totalVotes = results
    ? Object.values(results.playerVoteCounts || {}).reduce((a, b) => a + b, 0)
    : 0;

  const allPlayers = [
    ...(team1Players?.length ? team1Players : team1FallbackPlayers).map((p) => ({ ...p, team: team1Name })),
    ...(team2Players?.length ? team2Players : team2FallbackPlayers).map((p) => ({ ...p, team: team2Name })),
  ];

  if (loading) {
    return (
      <Modal transparent animationType="fade">
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </Modal>
    );
  }

  return (
    <Modal transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <Text style={styles.title}>⭐ Favourite Player</Text>
          <Text style={styles.subtitle}>
            {voted ? "Vote Results" : "Apne favourite player ko vote karo"}
          </Text>

          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {!voted ? (
            // ── Voting UI ──
            <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentPadding}>
              {/* Feedback textarea */}
              <View style={styles.feedbackSection}>
                <Text style={styles.label}>
                  Match Feedback <Text style={styles.labelOptional}>(optional)</Text>
                </Text>
                <TextInput
                  style={styles.textInput}
                  multiline
                  numberOfLines={2}
                  placeholder="Match ke baare mein kuch likhein..."
                  value={feedback}
                  onChangeText={setFeedback}
                  maxLength={300}
                />
                <Text style={styles.charCount}>{feedback.length}/300</Text>
              </View>

              <View style={styles.playersSection}>
                <Text style={styles.instructionText}>
                  Player select karo phir vote karo
                </Text>

                {/* Player selection cards */}
                {allPlayers.map((p) => {
                  const isSelected = selectedPlayerId === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => setSelectedPlayerId(p.id)}
                      style={[styles.playerCard, isSelected && styles.playerCardSelected]}
                    >
                      {/* Radio indicator + name */}
                      <View style={styles.playerInfo}>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                          {isSelected && <View style={styles.radioDot} />}
                        </View>
                        <Text style={styles.playerName}>{playerName(p)}</Text>
                      </View>

                      {/* Team badge */}
                      <View style={styles.teamBadge}>
                        <Text style={styles.teamBadgeText}>{p.team}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {/* Submit Vote button */}
                <TouchableOpacity
                  disabled={!selectedPlayerId || submitting}
                  onPress={() => handleVote(selectedPlayerId)}
                  style={[styles.submitButton, (!selectedPlayerId || submitting) && styles.submitButtonDisabled]}
                >
                  <Text style={styles.submitButtonText}>
                    {submitting ? "Submitting..." : "Vote Submit Karo ✓"}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            // ── Results UI ──
            <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentPadding}>
              {allPlayers.map((p) => {
                const voteCount = results?.playerVoteCounts?.[p.id] || 0;
                const pct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                return (
                  <View key={p.id} style={styles.resultRow}>
                    <View style={styles.resultHeader}>
                      <Text style={styles.resultName}>
                        {playerName(p)} <Text style={styles.resultTeam}>({p.team})</Text>
                      </Text>
                      <Text style={styles.resultPct}>
                        {pct}% ({voteCount})
                      </Text>
                    </View>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
                    </View>
                  </View>
                );
              })}
              <Text style={styles.totalVotesText}>Total votes: {totalVotes}</Text>
            </ScrollView>
          )}

          {/* Close / Skip button */}
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>{voted ? "Close" : "Skip"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  loadingText: {
    color: 'white',
    fontSize: 20,
    marginTop: 12,
  },
  modalCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    padding: 20,
    maxHeight: '90%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 14,
    marginBottom: 16,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    fontSize: 14,
  },
  contentScroll: {
    maxHeight: 400,
  },
  contentPadding: {
    paddingBottom: 16,
  },
  feedbackSection: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  labelOptional: {
    fontWeight: '400',
    color: '#9ca3af',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#1f2937',
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#d1d5db',
    textAlign: 'right',
    marginTop: 4,
  },
  playersSection: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 12,
  },
  instructionText: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 8,
  },
  playerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  playerCardSelected: {
    backgroundColor: '#fef2f2',
    borderColor: '#ef4444',
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioCircleSelected: {
    borderColor: '#ef4444',
    backgroundColor: '#ef4444',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'white',
  },
  playerName: {
    fontWeight: '600',
    color: '#1f2937',
  },
  teamBadge: {
    backgroundColor: '#f87171',
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  teamBadgeText: {
    color: 'white',
    fontSize: 12,
  },
  submitButton: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultRow: {
    marginBottom: 12,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  resultName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  resultTeam: {
    color: '#9ca3af',
    fontSize: 12,
  },
  resultPct: {
    color: '#dc2626',
    fontWeight: 'bold',
    fontSize: 14,
  },
  progressBarBg: {
    width: '100%',
    backgroundColor: '#e5e7eb',
    borderRadius: 9999,
    height: 8,
  },
  progressBarFill: {
    backgroundColor: '#ef4444',
    height: '100%',
    borderRadius: 9999,
  },
  totalVotesText: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 8,
  },
  closeButton: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  closeButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
