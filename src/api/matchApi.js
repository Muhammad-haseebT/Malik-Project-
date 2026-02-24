import axios from 'axios';
import { ip } from '../../config';

const BASE_URL = ip;

export const getMatches = () => {
  return axios.get(`${BASE_URL}match`);
};

export const getMatchByStatus = status => {
  return axios.get(`${BASE_URL}match/status/${status}`);
};

//sport is optional and status is required bot are passed as parameters
export const getMatchBySportAndStatus = (sport, status) => {
  const params = { status };

  if (sport !== 'All') {
    console.log(sport);
    params.name = sport;
  }

  return axios.get(`${BASE_URL}match/sport`, { params });
};

export const getMatchScorer = s => {
  return axios.get(`${BASE_URL}match/scorer/${s}`);
};

export const getMatchesByTournamentId = async tournamentId => {
  const r = await axios.get(`${BASE_URL}match/tournament/${tournamentId}`);
  console.log('API Response:', r);
  if (r.status === 200) {
    return r.data;
  } else {
    return [];
  }
};

export const createMatch = async matchData => {
  const r = await axios.post(`${BASE_URL}match`, matchData);
  return r.data; // object
};

export const updateMatch = async (matchData, matchId) => {
  const r = await axios.put(`${BASE_URL}match/${matchId}`, matchData);
  return r.data; // object
};

export const startMatch = async (matchId, matchData) => {
  const r = await axios.put(`${BASE_URL}match/start/${matchId}`, matchData);
  return r.data;
};
