import axios from "axios";
import { ip as API_URL } from "../../config";

export const getPlayers = () => {
    return axios.get(`${API_URL}player`);
}

export const addPlayer = (player) => {
    return axios.post(`${API_URL}player`, player);
}

export const updatePlayer = (id, player) => {
    return axios.put(`${API_URL}player/${id}`, player);
}

export const deletePlayer = (id) => {
    return axios.delete(`${API_URL}player/${id}`);
}
