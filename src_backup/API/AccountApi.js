import axios from 'axios';
import { ip } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
export const loginAccount = async accountData => {
  try {
    const response = await axios.post(`${ip}account/login`, accountData);
    await AsyncStorage.setItem('username', response.data.username);
    await AsyncStorage.setItem('AccountId', response.data.id.toString());
    await AsyncStorage.setItem('role', response.data.role);
    await AsyncStorage.setItem('name', response.data.name);

    return response.data;
  } catch (error) {
    throw error;
  }
};
