import axios from 'axios';
import { ip } from '../../config';

const url = ip;

export const getPlayerStats = async playerId => {
  try {
    const response = await axios.get(`${url}player/${playerId}/stats`);
    return response.data;
  } catch (error) {
    console.error('Error fetching player stats:', error);
    throw error;
  }
};

export const getTournamentStats = async tournamentId => {
  try {
    const response = await axios.get(`${url}tournament/${tournamentId}/stats`);
    return response.data;
  } catch (error) {
    console.error('Error fetching tournament stats:', error);
    throw error;
  }
};

export const getPlayerTournamentStats = async (playerId, tournamentId) => {
  try {
    const response = await axios.get(
      `${url}player/${playerId}/stats?tournamentId=${tournamentId}`,
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching player tournament stats:', error);
    throw error;
  }
};

export const getTournamentNamesandIds = async () => {
  try {
    const response = await axios.get(`${url}tournament/namesAndIds`);
    return response.data;
  } catch (error) {
    console.error('Error fetching tournament names and ids:', error);
    throw error;
  }
};
