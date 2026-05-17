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
  getPlayerRequestsByPlayerId,
  approvePlayerRequest,
  rejectPlayerRequest,
} from "../../../api/playerRequestApi";
import LoadingSpinner from "../../common/LoadingSpinner";

export default function PlayerRequests({ playerId }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const data = await getPlayerRequestsByPlayerId(playerId);
      setRequests(data);
    } catch (error) {
      console.error("Failed to fetch player requests:", error);
      Alert.alert("Error", "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (playerId) {
      fetchRequests();
    }
  }, [playerId]);

  const handleApprove = async (id) => {
    try {
      setLoading(true);
      await approvePlayerRequest(id);
      Alert.alert("Success", "Request approved!");
      fetchRequests();
    } catch (error) {
      console.error("Error approving request:", error);
      Alert.alert("Error", "Failed to approve request.");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (id) => {
    try {
      setLoading(true);
      await rejectPlayerRequest(id);
      Alert.alert("Success", "Request rejected.");
      fetchRequests();
    } catch (error) {
      console.error("Error rejecting request:", error);
      Alert.alert("Error", "Failed to reject request.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.headerTitle}>My Requests</Text>
      {requests.length === 0 ? (
        <Text style={styles.emptyText}>No pending requests.</Text>
      ) : (
        <View style={styles.listContainer}>
          {requests.map((req) => (
            <View key={req.requestId} style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.teamName}>
                  {req.teamName || "Unknown Team"}
                </Text>
                <Text style={styles.creatorText}>
                  Creator: {req.teamCreatorName || "Unknown Creator"}
                </Text>
                <Text style={styles.statusText}>
                  Status: <Text style={styles.statusValue}>{req.status}</Text>
                </Text>
              </View>

              {/* Only show actions if pending */}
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
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444', // red-500
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 16,
  },
  cardInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  creatorText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4b5563',
    marginTop: 4,
  },
  statusText: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 4,
  },
  statusValue: {
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    marginLeft: 16,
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
});
