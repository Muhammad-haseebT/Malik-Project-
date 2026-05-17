import axios from "axios";
import { ip as BASE_URL } from "../../config";

export const login = (data) => {
  return axios.post(`${BASE_URL}account/login`, data);
};
