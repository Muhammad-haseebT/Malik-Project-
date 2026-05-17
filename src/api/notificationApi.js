import axios from "axios";
import config from "../../config";

const API_URL = config.BASE_URL;

export const getAccountNotifications = async (accountId) => {
  return await axios.get(`${API_URL}notification/account/${accountId}`);
};

export const markNotificationAsRead = async (notificationId) => {
  return await axios.patch(`${API_URL}notification/${notificationId}/read`);
};
