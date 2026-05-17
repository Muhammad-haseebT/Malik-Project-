import axios from "axios";
import { ip as url } from "../../config";

export const getTournamentStats = async (tournamentId) => {
  try {
    const response = await axios.get(`${url}tournament/${tournamentId}/stats`);
    console.log(response.data);
    return response.data;
  } catch (error) {
    console.error("Error fetching tournament stats:", error);
    throw error;
  }
};

export const getPlayerTournamentStats = async (playerId, tournamentId) => {
  try {
    const response = await axios.get(
      `${url}player/${playerId}/stats?tournamentId=${tournamentId}`,
    );
    console.log(response.data);
    return response.data;
  } catch (error) {
    console.error("Error fetching player tournament stats:", error);
    throw error;
  }
};

export const getTournamentNamesandIds = async () => {
  try {
    const response = await axios.get(`${url}tournament/namesAndIds`);
    return response.data;
  } catch (error) {
    console.error("Error fetching tournament names and ids:", error);
    throw error;
  }
};

export const getPlayerStats = async (playerId, sport = null) => {
  try {
    const params = sport ? `?sport=${encodeURIComponent(sport)}` : "";
    const response = await axios.get(
      `${url}player/${playerId}/stats${params}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching player stats:", error);
    throw error;
  }
};

export const getPlayerStatsByIdAndSport = async (playerId, sport) => {
  try {
    const response = await axios.get(`${url}player/${playerId}/stats`, {
      params: { sport },
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching ${sport} stats for player ${playerId}:`, error);
    return null;
  }
};
export const getTopVotedPlayers = async (tournamentId) => {
  const r = await axios.get(
    `${url}api/favourite-player/top-voted/${tournamentId}`,
  );
  return r.data;
};

export const setManOfTournament = async (tournamentId, playerId) => {
  const r = await axios.post(
    `${url}api/favourite-player/set-mot/${tournamentId}/${playerId}`,
  );
  return r.data;
};

export const setManOfTournamentRanked = async (
  tournamentId,
  playerId,
  rank,
) => {
  const r = await axios.post(
    `${url}api/favourite-player/tournament/${tournamentId}/man-of-tournament`, 
    null,
    { params: { playerId, rank } },
  );
  return r.data;
};

export const getTopStatPlayers = async (tournamentId) => {
  const r = await axios.get(
    `${url}api/favourite-player/top-stats/${tournamentId}`,
  );
  return r.data;
};
