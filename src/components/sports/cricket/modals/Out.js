import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Modal, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const playerName = (player, fallback = 'Player') => player?.name || player?.playerName || fallback;

function CustomPicker({ value, onValueChange, items, placeholder }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedItem = items.find(item => String(item.id) === String(value));

  return (
    <>
      <TouchableOpacity 
        style={pickerStyles.pickerButton} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={selectedItem ? pickerStyles.pickerText : pickerStyles.pickerPlaceholder} numberOfLines={1}>
          {selectedItem ? playerName(selectedItem) : placeholder}
        </Text>
        <Icon name="chevron-down" size={20} color="#dc2626" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={pickerStyles.pickerModalOverlay}>
          <View style={pickerStyles.pickerModalContent}>
            <View style={pickerStyles.pickerModalHeader}>
              <Text style={pickerStyles.pickerModalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="x" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={pickerStyles.pickerOption}
                  onPress={() => {
                    onValueChange(item.id);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[
                    pickerStyles.pickerOptionText,
                    String(value) === String(item.id) && pickerStyles.pickerOptionTextSelected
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

const pickerStyles = StyleSheet.create({
  pickerButton: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerText: { color: '#dc2626', fontSize: 16, fontWeight: '600' },
  pickerPlaceholder: { color: '#dc2626', fontSize: 16 },
  pickerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  pickerModalContent: { backgroundColor: 'white', borderRadius: 12, padding: 16, maxHeight: '80%' },
  pickerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  pickerModalTitle: { fontSize: 18, fontWeight: 'bold' },
  pickerOption: { paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e5e7eb', flexDirection: 'row', justifyContent: 'space-between' },
  pickerOptionText: { fontSize: 16 },
  pickerOptionTextSelected: { color: '#dc2626', fontWeight: 'bold' },
});

export default function Out({
  mainModal,
  outModal,
  setData,
  socket,
  strikerId,
  nonStrikerId,
  team1Players,
  team2Players,
  battingTeamId,
  team1Id,
  team2Id,
  setIsWaiting,
  availableBatters,
  availableBowlers,
  isDoubleWicket,
  isNoballs,
}) {
  const [dismissalType, setDismissalType] = useState(isNoballs ? "Run Out" : "");
  const [caughtModal, setCaughtModal] = useState(false);
  const [aModal, setAModal] = useState(!isNoballs);
  const [batsmanModal, setBatsmanModal] = useState(false);
  const [runOutModal, setRunOutModal] = useState(isNoballs);
  const [newBatsmanId, setNewBatsmanId] = useState(null);
  const [fielderId, setFielderId] = useState(null);
  const [outPlayerId, setOutPlayerId] = useState(null);
  const [runs, setRuns] = useState(0);

  const types = [
    "Bowled",
    "Caught",
    "LBW",
    "Run Out",
    "Stumped",
    "Hit Wicket",
    "Retired",
    "Over The Fence",
    "One Hand One Bounce",
    "Mankad",
  ];

  const handleSubmit = () => {
    const f = {};
    if (dismissalType == "Caught") {
      f.fielderId = fielderId;
      f.outPlayerId = strikerId;
      f.newPlayerId = newBatsmanId;
      f.dismissalType = dismissalType;
    } else if (dismissalType == "Run Out") {
      f.fielderId = fielderId;
      f.outPlayerId = outPlayerId;
      f.newPlayerId = newBatsmanId;
      f.dismissalType = dismissalType;
      f.runsOnThisBall = Number(runs) || 0;
    } else if (dismissalType != "Mankad") {
      f.outPlayerId = strikerId;
      f.newPlayerId = newBatsmanId;
      f.dismissalType = dismissalType;
    } else {
      f.outPlayerId = nonStrikerId;
      f.newPlayerId = newBatsmanId;
      f.dismissalType = dismissalType;
    }

    if (typeof dismissalType === "string") {
      f.dismissalType = dismissalType.toLowerCase().replace(/ /g, "");
    }
    f.eventType = isNoballs ? "noball_runout" : "wicket";
    f.event = Number(runs) || 0;

    console.log(f);
    setData((prev) => {
      const updatedData = {
        ...prev,
        ...f,
      };
      if (socket && socket.readyState === WebSocket.OPEN) {
        console.log(updatedData);
        socket.send(JSON.stringify(updatedData));
      } else {
        console.warn("Socket not ready, data not sent");
      }
      return updatedData;
    });
  };

  const getFielderItems = () => {
    if (availableBowlers && availableBowlers.length > 0) {
      return availableBowlers.map(p => ({ id: p.id || p.playerId, name: p.name || p.playerName || 'Bowler' }));
    }
    const bowlingTeamPlayers = battingTeamId == team1Id ? team2Players : team1Players;
    return bowlingTeamPlayers.map(p => ({ id: p.id, name: playerName(p) }));
  };

  const getOutPlayerItems = () => {
    const battingPlayers = battingTeamId == team1Id ? team1Players : team2Players;
    const sName = playerName(
      battingPlayers.find(item => String(item.id) == String(strikerId)),
      'Striker',
    );
    const nsName = playerName(
      battingPlayers.find(item => String(item.id) == String(nonStrikerId)),
      'Non-Striker',
    );
    
    return [
      { id: strikerId, name: sName },
      { id: nonStrikerId, name: nsName }
    ];
  };

  const getNewBatsmanItems = () => {
    return availableBatters?.length > 0 ? availableBatters : [];
  };

  return (
    <View style={styles.container}>
      {aModal && (
        <>
          <View style={styles.header}>
            <Text style={styles.title}>Dismissal Type</Text>
            <TouchableOpacity
              onPress={() => {
                outModal(false);
                mainModal(true);
              }}
              style={styles.closeBtn}
            >
              <Icon name="x" size={24} color="white" />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.grid}>
              {types.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.typeBtn}
                  onPress={() => {
                    setDismissalType(item);
                    if (item == "Caught") {
                      setCaughtModal(true);
                      setAModal(false);
                    } else if (item == "Run Out") {
                      setRunOutModal(true);
                      setAModal(false);
                    } else if (
                      item == "Stumped" ||
                      item == "Hit Wicket" ||
                      item == "Bowled" ||
                      item == "LBW" ||
                      item == "Retired" ||
                      item == "Mankad" ||
                      item == "Over The Fence" ||
                      item == "One Hand One Bounce"
                    ) {
                      setBatsmanModal(true);
                      setAModal(false);
                    }
                  }}
                >
                  <Text style={styles.typeBtnText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </>
      )}

      {caughtModal && (
        <View style={styles.formContainer}>
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>Caught</Text>
            <TouchableOpacity
              onPress={() => {
                setCaughtModal(false);
                setAModal(true);
              }}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
          </View>
          
          <CustomPicker
            value={fielderId}
            onValueChange={setFielderId}
            items={getFielderItems()}
            placeholder="Select Fielder"
          />
          
          {!isDoubleWicket && (
            <CustomPicker
              value={newBatsmanId}
              onValueChange={setNewBatsmanId}
              items={getNewBatsmanItems()}
              placeholder="Select New Batsman"
            />
          )}
          
          <TouchableOpacity
            onPress={() => {
              setIsWaiting?.(true);
              setCaughtModal(false);
              outModal(false);
              mainModal(true);
              handleSubmit();
            }}
            style={styles.submitBtn}
          >
            <Text style={styles.submitBtnText}>Submit</Text>
          </TouchableOpacity>
        </View>
      )}

      {runOutModal && (
        <View style={styles.formContainer}>
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>Run Out</Text>
            <TouchableOpacity
              onPress={() => {
                setRunOutModal(false);
                setAModal(true);
              }}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Enter Runs"
            placeholderTextColor="#9ca3af"
            keyboardType="numeric"
            value={String(runs)}
            onChangeText={(val) => setRuns(val)}
          />
          
          <CustomPicker
            value={fielderId}
            onValueChange={setFielderId}
            items={getFielderItems()}
            placeholder="Select Fielder"
          />
          
          <CustomPicker
            value={outPlayerId}
            onValueChange={setOutPlayerId}
            items={getOutPlayerItems()}
            placeholder="Select Out Player"
          />
          
          {!isDoubleWicket && (
            <CustomPicker
              value={newBatsmanId}
              onValueChange={setNewBatsmanId}
              items={getNewBatsmanItems()}
              placeholder="Select New Batsman"
            />
          )}
          
          <TouchableOpacity
            onPress={() => {
              setIsWaiting?.(true);
              setRunOutModal(false);
              outModal(false);
              mainModal(true);
              handleSubmit();
            }}
            style={styles.submitBtn}
          >
            <Text style={styles.submitBtnText}>Submit</Text>
          </TouchableOpacity>
        </View>
      )}

      {batsmanModal && (
        <View style={styles.formContainer}>
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>{dismissalType}</Text>
            <TouchableOpacity
              onPress={() => {
                setBatsmanModal(false);
                setAModal(true);
              }}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
          </View>
          
          {!isDoubleWicket && (
            <CustomPicker
              value={newBatsmanId}
              onValueChange={setNewBatsmanId}
              items={getNewBatsmanItems()}
              placeholder="Select New Batsman"
            />
          )}
          
          <TouchableOpacity
            onPress={() => {
              setIsWaiting?.(true);
              setBatsmanModal(false);
              mainModal(true);
              outModal(false);
              handleSubmit();
            }}
            style={styles.submitBtn}
          >
            <Text style={styles.submitBtnText}>Submit</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#dc2626',
    padding: 12,
    marginTop: 12,
    borderRadius: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeBtn: {
    padding: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  typeBtn: {
    backgroundColor: 'white',
    width: '31%',
    height: 72,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    padding: 4,
  },
  typeBtnText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  formContainer: {
    marginTop: 8,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  formTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  backBtn: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#dc2626',
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: 'white',
    color: '#dc2626',
    padding: 16,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
  },
  submitBtn: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    color: '#dc2626',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
