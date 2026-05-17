import axios from "axios";
import { ip as API_URL } from "../../config";

export const createPlayerRequest = (playerRequest) => {
    return axios.post(`${API_URL}playerRequest`, playerRequest);
}

export const getPlayerRequestsByPlayerId = async (playerId) => {
    const r = await axios.get(`${API_URL}playerRequest/player/${playerId}`);
    return r.data ?? []; // array
};
//approve player request
export const approvePlayerRequest = async (playerRequestId) => {
    const r = await axios.put(`${API_URL}playerRequest/approve/${playerRequestId}`);
    return r.data;
};
//reject player request
export const rejectPlayerRequest = async (playerRequestId) => {
    const r = await axios.put(`${API_URL}playerRequest/reject/${playerRequestId}`);
    return r.data;
};

export const removePlayerFromTeam = async (teamId, playerId) => {
    const r = await axios.delete(`${API_URL}playerRequest/team/${teamId}/player/${playerId}`);
    return r.data;
};
