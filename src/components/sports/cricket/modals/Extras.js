import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function Extras({
  mainModal,
  extraType,
  setData,
  setExtraModal,
  socket,
  setIsWaiting,
}) {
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
});
