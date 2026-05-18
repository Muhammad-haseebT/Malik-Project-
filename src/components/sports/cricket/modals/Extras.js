import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';

export default function Extras({
  mainModal,
  extraType,
  setData,
  setExtraModal,
  socket,
  setIsWaiting,
  onNbRoTransition,
}) {
  const [customRuns, setCustomRuns] = useState('0');
  const list = [
    { name: extraType, value: 1 },
    { name: extraType, value: 2 },
    { name: extraType, value: 3 },
    { name: extraType, value: 4 },
    { name: extraType, value: 5 },
    { name: extraType, value: 6 },
    { name: extraType, value: 7 },
  ];
  const sendData = (value, type) => {
    setData((prev) => {
      const data = {
        ...prev,
        event: value,
        eventType: type,
      };
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
      } else {
        console.warn("Socket not ready, data not sent");
      }
      return data;
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            setExtraModal(false);
            mainModal(true);
          }}
        >
          <Text style={styles.closeText}>Close</Text>
        </TouchableOpacity>
      </View>

      {extraType == "noball" || extraType == "wide" ? (
        <View style={styles.grid}>
          {list.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.button}
              onPress={() => {
                setIsWaiting?.(true);
                sendData(item.value - 1, extraType);
                setExtraModal(false);
                mainModal(true);
              }}
            >
              <Text style={styles.buttonText}>
                {item.value - 1 == 0 ? "" : item.value - 1}{" "}
                {item.name == "wide" ? "WD" : "NB"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.grid}>
          {list.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.button}
              onPress={() => {
                setIsWaiting?.(true);
                sendData(item.value, extraType);
                setExtraModal(false);
                mainModal(true);
              }}
            >
              <Text style={styles.buttonText}>
                {item.value} {item.name == "bye" ? "B" : "LB"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {extraType == "noball" && (
        <View style={styles.customNbContainer}>
          <Text style={styles.customNbLabel}>Custom No Ball runs:</Text>
          <View style={styles.customNbRow}>
            <TextInput
              style={styles.customNbInput}
              keyboardType="numeric"
              value={customRuns}
              onChangeText={setCustomRuns}
              placeholder="e.g. 4"
              placeholderTextColor="#9ca3af"
            />
            <TouchableOpacity
              style={styles.customNbSubmitBtn}
              onPress={() => {
                const val = parseInt(customRuns, 10) || 0;
                setIsWaiting?.(true);
                sendData(val, "noball");
                setExtraModal(false);
                mainModal(true);
              }}
            >
              <Text style={styles.customNbSubmitBtnText}>Submit NB</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.nbRoBtn}
            onPress={() => {
              const val = parseInt(customRuns, 10) || 0;
              onNbRoTransition?.(val);
            }}
          >
            <Text style={styles.nbRoBtnText}>NB + Run Out (NB+RO)</Text>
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
    justifyContent: 'flex-start',
    marginBottom: 8,
  },
  closeText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  button: {
    backgroundColor: 'white',
    width: '32%',
    height: 80,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  buttonText: {
    color: '#dc2626',
    fontSize: 24,
    fontWeight: 'bold',
  },
  customNbContainer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  customNbLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  customNbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  customNbInput: {
    flex: 1,
    backgroundColor: 'white',
    color: 'black',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  customNbSubmitBtn: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customNbSubmitBtnText: {
    color: '#dc2626',
    fontWeight: '700',
    fontSize: 14,
  },
  nbRoBtn: {
    backgroundColor: '#eab308',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  nbRoBtnText: {
    color: 'black',
    fontWeight: '700',
    fontSize: 14,
  },
});
