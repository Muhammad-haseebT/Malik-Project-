import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Modal, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function MoreModal({
  onClose,
  onPenalty,
  onDLS,
  onSuperOver,
  onSubstitute,
  isSuperOverPending = false,
  isSecondInnings = false,
}) {
  const [view, setView] = useState("menu");
  const [penaltyRuns, setPenaltyRuns] = useState(5);
  const [dlsTarget, setDlsTarget] = useState("");

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {view === "menu"
                ? "More Options"
                : view === "penalty"
                  ? "Penalty Runs"
                  : "DLS Method"}
            </Text>
            <TouchableOpacity
              onPress={view === "menu" ? onClose : () => setView("menu")}
              style={styles.closeButton}
            >
              <Icon name="x" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* ── MENU ── */}
            {view === "menu" && (
              <View style={styles.menuContainer}>
                <MoreOption
                  icon={<Icon name="alert-triangle" size={24} color="#f97316" />}
                  title="Penalty Runs"
                  desc="Add penalty runs to the batting team's score"
                  onClick={() => setView("penalty")}
                  color="orange"
                />

                {isSecondInnings && (
                  <MoreOption
                    icon={<Icon name="cloud-rain" size={24} color="#3b82f6" />}
                    title="DLS Method"
                    desc="Set a revised DLS target (rain / interruption)"
                    onClick={() => setView("dls")}
                    color="blue"
                  />
                )}

                {isSuperOverPending && (
                  <MoreOption
                    icon={<Icon name="zap" size={24} color="#eab308" />}
                    title="Start Super Over"
                    desc="Match tied! Click to begin the super over"
                    onClick={() => {
                      onSuperOver();
                      onClose();
                    }}
                    color="yellow"
                    highlight
                  />
                )}

                <MoreOption
                  icon={<Icon name="users" size={24} color="#10b981" />}
                  title="Substitute Player"
                  desc="Substitute an injured player"
                  onClick={() => {
                    onSubstitute();
                  }}
                  color="green"
                />
              </View>
            )}

            {/* ── PENALTY ── */}
            {view === "penalty" && (
              <View>
                <Text style={styles.descText}>
                  Select or enter the number of penalty runs to add to the batting
                  team's score. No ball will be counted.
                </Text>

                <View style={styles.penaltyGrid}>
                  {[1, 2, 3, 5, 10].map((r) => (
                    <TouchableOpacity
                      key={r}
                      onPress={() => setPenaltyRuns(r)}
                      style={[
                        styles.penaltyBtn,
                        penaltyRuns === r ? styles.penaltyBtnActive : styles.penaltyBtnInactive
                      ]}
                    >
                      <Text style={[
                        styles.penaltyBtnText,
                        penaltyRuns === r ? styles.penaltyBtnTextActive : styles.penaltyBtnTextInactive
                      ]}>
                        {r}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.customRow}>
                  <Text style={styles.customLabel}>Custom:</Text>
                  <TextInput
                    style={styles.customInput}
                    keyboardType="numeric"
                    value={String(penaltyRuns)}
                    onChangeText={(val) => {
                      const num = parseInt(val, 10);
                      if (!isNaN(num)) setPenaltyRuns(num);
                      else if (val === "") setPenaltyRuns("");
                    }}
                  />
                </View>

                <TouchableOpacity
                  onPress={() => {
                    const pr = parseInt(penaltyRuns, 10);
                    if (pr > 0) {
                      onPenalty(pr);
                      onClose();
                    }
                  }}
                  style={styles.submitBtn}
                >
                  <Text style={styles.submitBtnText}>
                    + {penaltyRuns} Penalty Run{penaltyRuns !== 1 && penaltyRuns !== '1' ? "s" : ""}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── DLS ── */}
            {view === "dls" && (
              <View>
                <Text style={styles.descText}>
                  Enter the new DLS revised target. The required run rate will
                  automatically recalculate.
                </Text>

                <View style={styles.dlsContainer}>
                  <Text style={styles.dlsLabel}>Revised Target (runs)</Text>
                  <TextInput
                    style={styles.dlsInput}
                    keyboardType="numeric"
                    placeholder="e.g. 145"
                    value={dlsTarget}
                    onChangeText={setDlsTarget}
                  />
                </View>

                <TouchableOpacity
                  onPress={() => {
                    const target = parseInt(dlsTarget, 10);
                    if (target > 0) {
                      onDLS(target);
                      onClose();
                    }
                  }}
                  disabled={!dlsTarget || parseInt(dlsTarget, 10) <= 0}
                  style={[styles.submitBtnDls, (!dlsTarget || parseInt(dlsTarget, 10) <= 0) && styles.submitBtnDisabled]}
                >
                  <Text style={styles.submitBtnText}>
                    Set DLS Target: {dlsTarget || "—"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function MoreOption({ icon, title, desc, onClick, color, highlight }) {
  const getBorderColor = () => {
    switch (color) {
      case 'orange': return '#fed7aa';
      case 'blue': return '#bfdbfe';
      case 'yellow': return '#fde047';
      case 'green': return '#a7f3d0';
      default: return '#e5e7eb';
    }
  };

  return (
    <TouchableOpacity
      onPress={onClick}
      style={[
        styles.optionCard,
        { borderColor: getBorderColor() },
        highlight && styles.optionCardHighlight
      ]}
    >
      <View style={styles.optionIcon}>{icon}</View>
      <View style={styles.optionTextContainer}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionDesc}>{desc}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  closeButton: {
    padding: 4,
    borderRadius: 20,
  },
  menuContainer: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    backgroundColor: 'white',
    marginBottom: 12,
  },
  optionCardHighlight: {
    backgroundColor: '#fefce8',
  },
  optionIcon: {
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontWeight: '600',
    color: '#1f2937',
    fontSize: 16,
  },
  optionDesc: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  descText: {
    color: '#6b7280',
    fontSize: 14,
    marginBottom: 16,
  },
  penaltyGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  penaltyBtn: {
    height: 56,
    width: '18%',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  penaltyBtnActive: {
    backgroundColor: '#dc2626',
  },
  penaltyBtnInactive: {
    backgroundColor: '#f3f4f6',
  },
  penaltyBtnText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  penaltyBtnTextActive: {
    color: 'white',
  },
  penaltyBtnTextInactive: {
    color: '#1f2937',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  customLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginRight: 12,
  },
  customInput: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 8,
    width: 96,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  submitBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitBtnDls: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.4,
  },
  submitBtnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  dlsContainer: {
    marginBottom: 24,
  },
  dlsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  dlsInput: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1f2937',
  },
});
