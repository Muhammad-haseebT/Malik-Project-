import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import { ip } from '../../config';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function CreateTournament({ navigation, route }) {
  const { seasonId, sportId } = route.params || {};

  // Form States
  const [name, setName] = useState('');
  const [organizerEmail, setOrganizerEmail] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  // Selection States
  const [tournamentStage, setTournamentStage] = useState('round_robin');
  const [playerType, setPlayerType] = useState('male');
  const [tournamentType, setTournamentType] = useState('hard');
  const [loading, setLoading] = useState(false);

  // Helper: Format Date for Backend (yyyy-MM-dd)
  const formatDate = date => {
    return date.toISOString().split('T')[0];
  };

  const onStartDateChange = (event, selectedDate) => {
    setShowStartPicker(false);
    if (selectedDate) setStartDate(selectedDate);
  };

  const onEndDateChange = (event, selectedDate) => {
    setShowEndPicker(false);
    if (selectedDate) setEndDate(selectedDate);
  };

  // 🔹 Validation Logic (Matches Android)
  const validateForm = () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Tournament name is required');
      return false;
    }
    if (!organizerEmail.trim()) {
      Alert.alert('Validation Error', 'Organizer username/email is required');
      return false;
    }
    // Deep date comparison
    const start = new Date(formatDate(startDate));
    const end = new Date(formatDate(endDate));
    if (start > end) {
      Alert.alert('Validation Error', 'Start date cannot be after end date');
      return false;
    }
    return true;
  };

  const handleCreateTournament = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        seasonId: Number(seasonId),
        sportsId: Number(sportId),
        username: organizerEmail.trim(),
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
        playerType: playerType,
        tournamentType: tournamentType,
        tournamentStage: tournamentStage, // ✅ correct field
      };

      console.log('Sending Payload:', payload);

      const response = await axios.post(`${ip}tournament`, payload);

      if (response.status === 200 || response.status === 201) {
        Alert.alert('Success', 'Tournament created successfully');
        navigation.goBack();
      }
    } catch (error) {
      console.log('Backend Error Response:', error.response?.data);
      const detail = error.response?.data?.message || 'Check your fields';
      Alert.alert('Error 400', detail);
    } finally {
      setLoading(false);
    }
  };
  // 🔹 RadioOption Component (Internal)
  const RadioOption = ({ label, value, selectedValue, onSelect }) => (
    <TouchableOpacity style={styles.radioRow} onPress={() => onSelect(value)}>
      <View
        style={[
          styles.radioCircle,
          selectedValue === value && styles.radioSelected,
        ]}
      />
      <Text style={styles.radioText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Image
          source={require('../../assets/image.png')}
          style={styles.banner}
        />

        <View style={styles.form}>
          <Text style={styles.label}>Tournament Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter tournament name"
            placeholderTextColor="#64748B"
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.label}>Start Date</Text>
              <TouchableOpacity
                style={styles.dateBtn}
                onPress={() => setShowStartPicker(true)}
              >
                <Text style={{ color: 'white' }}>{formatDate(startDate)}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>End Date</Text>
              <TouchableOpacity
                style={styles.dateBtn}
                onPress={() => setShowEndPicker(true)}
              >
                <Text style={{ color: 'white' }}>{formatDate(endDate)}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Tournament Type</Text>
          <View style={styles.row}>
            <RadioOption
              label="Hard"
              value="hard"
              selectedValue={tournamentType}
              onSelect={setTournamentType}
            />
            <RadioOption
              label="Tennis"
              value="tennis"
              selectedValue={tournamentType}
              onSelect={setTournamentType}
            />
          </View>

          <Text style={styles.sectionTitle}>Tournament Stages</Text>
          <RadioOption
            label="Round Robin"
            value="round_robin"
            selectedValue={tournamentStage}
            onSelect={setTournamentStage}
          />
          <RadioOption
            label="Round Robin + Knockout"
            value="round_robin_knock"
            selectedValue={tournamentStage}
            onSelect={setTournamentStage}
          />
          <RadioOption
            label="Knock Out"
            value="knock_out"
            selectedValue={tournamentStage}
            onSelect={setTournamentStage}
          />
          <RadioOption
            label="League"
            value="league"
            selectedValue={tournamentStage}
            onSelect={setTournamentStage}
          />

          <Text style={styles.sectionTitle}>Player Type</Text>
          <View style={styles.row}>
            <RadioOption
              label="Male"
              value="male"
              selectedValue={playerType}
              onSelect={setPlayerType}
            />
            <RadioOption
              label="Female"
              value="female"
              selectedValue={playerType}
              onSelect={setPlayerType}
            />
          </View>

          <Text style={styles.label}>Organizer Email / Username</Text>
          <TextInput
            style={styles.input}
            value={organizerEmail}
            onChangeText={setOrganizerEmail}
            placeholder="abc@biit.edu.pk"
            placeholderTextColor="#64748B"
          />

          <TouchableOpacity
            style={styles.btnSubmit}
            onPress={handleCreateTournament}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0F172A" />
            ) : (
              <Text style={styles.btnText}>SUBMIT</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {showStartPicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display="default"
          onChange={onStartDateChange}
        />
      )}
      {showEndPicker && (
        <DateTimePicker
          value={endDate}
          mode="date"
          display="default"
          onChange={onEndDateChange}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  banner: { width: '100%', height: 180 },
  form: { padding: 20 },
  label: { color: '#38BDF8', fontSize: 14, fontWeight: 'bold', marginTop: 15 },
  sectionTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#1E293B',
    color: 'white',
    padding: 12,
    borderRadius: 8,
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#334155',
  },
  dateBtn: {
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    marginTop: 5,
    alignItems: 'center',
  },
  row: { flexDirection: 'row', justifyContent: 'flex-start' },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginRight: 25,
  },
  radioCircle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#38BDF8',
    marginRight: 10,
  },
  radioSelected: { backgroundColor: '#38BDF8' },
  radioText: { color: '#94A3B8', fontSize: 15 },
  btnSubmit: {
    backgroundColor: '#38BDF8',
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  btnText: { color: '#0F172A', fontWeight: 'bold', fontSize: 18 },
});
