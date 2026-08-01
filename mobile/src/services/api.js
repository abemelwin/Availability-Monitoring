import AsyncStorage from '@react-native-async-storage/async-storage';

// Change this to your machine's local IP when testing on physical device
// For Expo on same network: use your computer's IP (e.g., 192.168.1.x:5000)
const BASE_URL = 'http://10.0.2.2:5000/api'; // Android emulator default
// const BASE_URL = 'http://localhost:5000/api'; // iOS simulator

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

/**
 * Get stored token
 */
export const getToken = async () => {
  return AsyncStorage.getItem(TOKEN_KEY);
};

/**
 * Store token and user
 */
export const saveAuth = async (token, user) => {
  await AsyncStorage.setItem(TOKEN_KEY, token);
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
};

/**
 * Clear stored auth data
 */
export const clearAuth = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
};

/**
 * Get stored user object
 */
export const getStoredUser = async () => {
  const userStr = await AsyncStorage.getItem(USER_KEY);
  return userStr ? JSON.parse(userStr) : null;
};

/**
 * Authenticated fetch helper
 */
export const apiFetch = async (endpoint, options = {}) => {
  const token = await getToken();

  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data;
};

/**
 * Login
 */
export const loginApi = async (email, password) => {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  await saveAuth(data.token, data.user);
  return data;
};

/**
 * Get current user profile
 */
export const getMe = async () => {
  return apiFetch('/auth/me');
};

/**
 * Update technician status
 */
export const updateStatus = async (technicianId, status) => {
  return apiFetch(`/technicians/${technicianId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
};

/**
 * Send location update
 */
export const sendLocation = async (technicianId, locationData) => {
  return apiFetch(`/technicians/${technicianId}/location`, {
    method: 'POST',
    body: JSON.stringify(locationData),
  });
};
