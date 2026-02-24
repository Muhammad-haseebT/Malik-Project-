import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
// AsyncStorage import karein
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loginAccount } from '../API/AccountApi';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter both username and password');
      return;
    }

    try {
      const accountData = { username, password };
      // Maan lete hain loginResult mein wo sab data hai jo Android screen par dikh raha hai
      const loginResult = await loginAccount(accountData);

      // --- Sab data AsyncStorage mein save karna (Android SharedPreferences ki tarah) ---
      const stringId = loginResult.id.toString();
      const stringPlayerId = loginResult.playerId
        ? loginResult.playerId.toString()
        : '0';

      await AsyncStorage.multiSet([
        ['name', loginResult.name],
        ['id', stringId],
        ['playerId', stringPlayerId],
        ['role', loginResult.role],
        ['username', loginResult.username],
      ]);

      console.log('User Data saved successfully');
      navigation.replace('HomeDrawer');
    } catch (error) {
      Alert.alert(
        'Login Failed',
        error.message || 'Invalid Username or Password',
      );
    }
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />

      <View style={styles.container}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/Logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your username"
            placeholderTextColor="#64748B"
            onChangeText={text => setUsername(text)}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#64748B"
            secureTextEntry={true}
            onChangeText={text => setPassword(text)}
          />

          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>LOGIN</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footerText}>Sports Management System</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

// Styles remains the same as your provided code
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  container: { flex: 1, padding: 30, justifyContent: 'center' },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 120, height: 120, marginBottom: 20 },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: '#94A3B8', fontSize: 16, marginTop: 5 },
  inputContainer: { width: '100%' },
  label: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    height: 55,
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  loginButton: {
    backgroundColor: '#38BDF8',
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 35,
    elevation: 5,
  },
  loginButtonText: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  footerText: {
    color: '#475569',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
});
