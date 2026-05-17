import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { updateAccount, addAccount } from '../api/accountsApi';

const AccountForm = ({
  accountname,
  accountusername,
  accountid,
  onClose,
  check,
}) => {
  const [name, setName] = useState(accountname || '');
  const [username, setUsername] = useState(accountusername || '');
  const [password, setPassword] = useState('');

  const handleSubmit = async () => {
    if (!name || !username || (check === 'Add' && !password)) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      if (check === 'Update') {
        const accountData = {
          id: accountid,
          name,
          username,
          ...(password ? { password } : {}), // Only include password if changed
        };
        await updateAccount(accountid, accountData);
        Alert.alert('Success', 'Account updated successfully');
      } else {
        await addAccount({ name, username, password });
        Alert.alert('Success', 'Account added successfully');
      }
      onClose();
    } catch (error) {
      console.error(error);
      Alert.alert(
        'Error',
        check === 'Update'
          ? 'Failed to update account'
          : 'Failed to add account',
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {check === 'Update' ? 'Update Account' : 'Add Account'}
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Name"
        value={name}
        onChangeText={setName}
        placeholderTextColor="#9ca3af"
      />

      <TextInput
        style={styles.input}
        placeholder="Username (Arid No/Email)"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        placeholderTextColor="#9ca3af"
      />

      <TextInput
        style={styles.input}
        placeholder={
          check === 'Update' ? 'New Password (Optional)' : 'Password'
        }
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholderTextColor="#9ca3af"
      />

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>
          {check === 'Update' ? 'Update' : 'Add'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#dc2626',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#dc2626',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default AccountForm;
