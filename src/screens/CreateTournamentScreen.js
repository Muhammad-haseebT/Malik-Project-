import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { createTournamentAPi, updateTournamentAPi } from '../api/tournamentAPi';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CreateTournamentScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const params = route.params || {};
  const { seasonID, sportID, tournamentId, type } = params;

  useEffect(() => {
    AsyncStorage.getItem("account").then(res => {
      if (res) {
        const account = JSON.parse(res);
        if (account?.role?.toUpperCase() !== "ADMIN") {
          Alert.alert("Access Denied", "Only Admin can create tournaments");
          navigation.goBack();
        }
      }
    });
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const [loading, setLoading] = useState(false);

  // Pre-fill form data if editing or passed via params
  const [formData, setFormData] = useState({
    name: params.name || '',
    startDate: params.startDate || today,
    endDate: params.endDate || today,
    stage: params.stage || 'roundRobin',
    playerType: params.playerType || 'male',
    tournamentType: params.tournamentType || 'hard',
    username: params.username || '',
    seasonId: seasonID,
    sportsId: sportID,
    doubleWicket: params.doubleWicket || false,
  });

  useEffect(() => {
    if (type === 'edit' && tournamentId) {
      setFormData(prev => ({
        ...prev,
        ...params.tournamentData, // Assuming full object might be passed, or individually above
      }));
    }
  }, [type, tournamentId, params]);

  const handleSubmit = async () => {
    if (!formData.name || !formData.username) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      console.log('Submitting Tournament Data:', formData);
      if (type === 'edit') {
        await updateTournamentAPi(tournamentId, formData);
        Alert.alert('Success', 'Tournament updated successfully!');
      } else {
        await createTournamentAPi(formData);
        Alert.alert('Success', 'Tournament created successfully!');
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error creating tournament:', error);
      Alert.alert('Error', 'Failed to save tournament.');
    } finally {
      setLoading(false);
    }
  };

  const RadioGroup = ({ label, options, selectedValue, onSelect }) => (
    <View style={styles.radioGroup}>
      <Text style={styles.label}>{label}</Text>
      {options.map(option => (
        <TouchableOpacity
          key={option.value}
          style={styles.radioButton}
          onPress={() => onSelect(option.value)}
        >
          <Icon
            name={
              selectedValue === option.value
                ? 'radio-button-on'
                : 'radio-button-off'
            }
            size={20}
            color={selectedValue === option.value ? '#dc2626' : '#6b7280'}
          />
          <Text style={styles.radioLabel}>{option.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {type === 'edit' ? 'Edit Tournament' : 'Create Tournament'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Banner Removed per user request */}

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.label}>Tournament Name</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={text => setFormData({ ...formData, name: text })}
            placeholder="Enter tournament name"
          />

          {/* Dates - Simplified as text input for now, ideally DatePicker */}
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Start Date</Text>
              <TextInput
                style={styles.input}
                value={formData.startDate}
                placeholder="YYYY-MM-DD"
                onChangeText={text =>
                  setFormData({ ...formData, startDate: text })
                }
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>End Date</Text>
              <TextInput
                style={styles.input}
                value={formData.endDate}
                placeholder="YYYY-MM-DD"
                onChangeText={text =>
                  setFormData({ ...formData, endDate: text })
                }
              />
            </View>
          </View>

          <RadioGroup
            label="Tournament Stages"
            options={[
              { value: 'roundRobin', label: 'Round Robin' },
              { value: 'roundRobinKnockout', label: 'Round Robin + Knock out' },
              { value: 'knockOut', label: 'Knock Out Rounds' },
              { value: 'league', label: 'League' },
            ]}
            selectedValue={formData.stage}
            onSelect={val => setFormData({ ...formData, stage: val })}
          />

          <RadioGroup
            label="Player Type"
            options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
            ]}
            selectedValue={formData.playerType}
            onSelect={val => setFormData({ ...formData, playerType: val })}
          />

          <RadioGroup
            label="Tournament Type"
            options={[
              { value: 'hard', label: 'Hard Ball' },
              { value: 'tennis', label: 'Tape Ball' },
            ]}
            selectedValue={formData.tournamentType}
            onSelect={val => setFormData({ ...formData, tournamentType: val })}
          />

          {/* Double Wicket Checkbox */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setFormData({ ...formData, doubleWicket: !formData.doubleWicket })}
          >
            <Icon
              name={formData.doubleWicket ? 'checkbox' : 'square-outline'}
              size={24}
              color={formData.doubleWicket ? '#dc2626' : '#6b7280'}
            />
            <Text style={styles.checkboxLabel}>Double Wicket Format (Cricket)</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Organizer Email / Arid No</Text>
          <TextInput
            style={styles.input}
            value={formData.username}
            onChangeText={text => setFormData({ ...formData, username: text })}
            placeholder="Enter email or Arid No"
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <LoadingSpinner color="white" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>
                {type === 'edit' ? 'Update Tournament' : 'Create Tournament'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    backgroundColor: '#dc2626',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 16,
  },
  content: {
    paddingBottom: 40,
  },
  content: {
    paddingBottom: 40,
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#dc2626',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  col: {
    flex: 1,
  },
  radioGroup: {
    marginBottom: 20,
  },
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    padding: 8,
  },
  radioLabel: {
    marginLeft: 8,
    fontSize: 16,
    color: '#1f2937',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 8,
  },
  checkboxLabel: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  submitButton: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    elevation: 2,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default CreateTournamentScreen;
