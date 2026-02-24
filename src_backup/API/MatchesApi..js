import axios from 'axios';
import { ip } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const getLiveMatches = async () => {
  try {
    const accountId = await AsyncStorage.getItem('AccountId');

    const response = await axios.get(`${ip}matches/live`, {
      headers: {
        AccountId: accountId,
      },
    });

    return response.data;
  } catch (error) {
    throw error;
  }
};
