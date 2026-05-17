import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import {
  getTeamRequests,
  approveTeamRequest,
  rejectTeamRequest,
} from "../../../api/teamApi";
import LoadingSpinner from "../../common/LoadingSpinner";

export default function AdminTeamRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const fetchRequests = async () => {
    try {
      const data = await getTeamRequests();
      setRequests(data);
    } catch (error) {
      console.error("Failed to fetch team requests:", error);
      Alert.alert("Error", "Failed to load team requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async (id) => {
    try {
      await approveTeamRequest(id);
      Alert.alert("Success", "Team approved!");
      fetchRequests();
    } catch (error) {
      console.error("Error approving team:", error);
      Alert.alert("Error", "Failed to approve team.");
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectTeamRequest(id);
      Alert.alert("Success", "Team rejected.");
      fetchRequests();
    } catch (error) {
      console.error("Error rejecting team:", error);
      Alert.alert("Error", "Failed to reject team.");
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.headerTitle}>Team Requests</Text>
      {requests.length === 0 ? (
        <Text style={styles.emptyText}>No pending team requests.</Text>
      ) : (
        <View style={styles.listContainer}>
          {requests.map((req, index) => (
            <TouchableOpacity
              key={index}
              style={styles.card}
              onPress={() => toggleExpand(req.requestId)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleContainer}>
                  <View style={styles.teamNameRow}>
                    <Text style={styles.teamName}>{req.teamName}</Text>
                    <Icon
                      name={expandedId === req.requestId ? "chevron-up" : "chevron-down"}
                      size={18}
                      color="#111827"
                      style={{ marginLeft: 8 }}
                    />
                  </View>
                  <Text style={styles.captainText}>
                    Captain: <Text style={styles.captainName}>{req.CaptainName || "N/A"}</Text>
                  </Text>
                </View>

                {req.status?.toUpperCase() === "PENDING" && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={styles.approveButton}
                      onPress={() => handleApprove(req.requestId)}
                    >
                      <Icon name="check" size={20} color="#16a34a" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectButton}
                      onPress={() => handleReject(req.requestId)}
                    >
                      <Icon name="x" size={20} color="#dc2626" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Expandable Player List */}
              {expandedId === req.requestId && (
                <View style={styles.expandedContainer}>
                  <Text style={styles.expandedHeader}>Team Players:</Text>
                  {req.players && req.players.length > 0 ? (
                    req.players.map((player, idx) => (
                      <View key={idx} style={styles.playerRow}>
                        <Text style={styles.playerName}>{player.name}</Text>
                        <Text style={styles.playerUsername}>@{player.username}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noPlayersText}>No players listed.</Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f9fafb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 24,
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 16,
  },
  listContainer: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardHeader: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleContainer: {
    flex: 1,
  },
  teamNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  captainText: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 4,
  },
  captainName: {
    fontWeight: '500',
    color: '#111827',
  },
  actionButtons: {
    flexDirection: 'row',
  },
  approveButton: {
    padding: 8,
    backgroundColor: '#dcfce7',
    borderRadius: 20,
    marginLeft: 8,
  },
  rejectButton: {
    padding: 8,
    backgroundColor: '#fee2e2',
    borderRadius: 20,
    marginLeft: 8,
  },
  expandedContainer: {
    backgroundColor: '#f9fafb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  expandedHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  playerName: {
    fontSize: 14,
    color: '#4b5563',
  },
  playerUsername: {
    fontSize: 12,
    color: '#9ca3af',
  },
  noPlayersText: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});
