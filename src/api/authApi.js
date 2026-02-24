import axios from 'axios';
import { ip } from '../../config';

const BASE_URL = ip;

export const login = data => {
  return axios.post(`${BASE_URL}account/login`, data);
};
