import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { updateAccount, addAccount } from '../../../api/accountsApi';

const AccountForm = ({
  accountname,
  accountusername,
  accountid,
  onClose,
  check, // "Update" or "Add"
}) => {
  const [account, setAccount] = useState({
    name: accountname || "",
    username: accountusername || "",
    password: "",
    confirmPassword: "",
  });

  const handleUpdateAccount = async () => {
    try {
      await updateAccount(accountid, account);
      Alert.alert("Success", "Account updated successfully");
      setTimeout(() => {
        if(onClose) onClose();
      }, 1000);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to update account");
      setTimeout(() => {
        if(onClose) onClose();
      }, 1000);
    }
  };

  const handleAddAccount = async () => {
    try {
      await addAccount(account);
      Alert.alert("Success", "Account added successfully");
      setTimeout(() => {
        if(onClose) onClose();
      }, 1000);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to add account");
      setTimeout(() => {
        if(onClose) onClose();
      }, 1000);
    }
  };

  const handleSubmit = () => {
    if (account.password !== account.confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }
    if (check === "Update") {
      handleUpdateAccount();
    } else {
      handleAddAccount();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>{check} Account</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Name"
        value={account.name}
        onChangeText={(text) => setAccount({ ...account, name: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="Username"
        value={account.username}
        onChangeText={(text) => setAccount({ ...account, username: text })}
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={account.password}
        onChangeText={(text) => setAccount({ ...account, password: text })}
        secureTextEntry
      />

      <TextInput
        style={styles.input}
        placeholder="Confirm Password"
        value={account.confirmPassword}
        onChangeText={(text) => setAccount({ ...account, confirmPassword: text })}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleSubmit} activeOpacity={0.8}>
        <Text style={styles.buttonText}>{check}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    width: '100%',
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ef4444', // text-red-500
    textAlign: 'center',
    marginBottom: 16,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ef4444', // border-red-500
    borderRadius: 4,
    padding: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#ef4444', // bg-red-500
    padding: 10,
    borderRadius: 4,
    marginTop: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default AccountForm;
