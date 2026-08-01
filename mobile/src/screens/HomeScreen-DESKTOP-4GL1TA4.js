import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Switch, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { useAuth } from '../context/AuthContext';
import { updateStatus, sendLocation } from '../services/api';

const STATUS_LABELS = {
  available: 'Available',
  unavailable: 'Unavailable',
  on_job: 'On Job',
  offline: 'Offline',
};

const STATUS_COLORS = {
  available: '#4caf50',
  unavailable: '#f44336',
  on_job: '#ff9800',
  offline: '#9e9e9e',
};

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [status, setStatus] = useState(user?.status || 'offline');
  const [isUpdating, setIsUpdating] = useState(false);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const locationInterval = useRef(null);

  const isAvailable = status === 'available' || status === 'on_job';

  // Start/stop GPS tracking based on status
  useEffect(() => {
    if (status === 'available' || status === 'on_job') {
      startLocationTracking();
    } else {
      stopLocationTracking();
    }

    return () => stopLocationTracking();
  }, [status]);

  const startLocationTracking = async () => {
    try {
      const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
      if (permStatus !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is needed to track availability.');
        return;
      }

      setLocationEnabled(true);

      // Send location every 30 seconds
      locationInterval.current = setInterval(async () => {
        try {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });

          await sendLocation(user.id, {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy,
            speed: loc.coords.speed,
            heading: loc.coords.heading,
          });
        } catch (err) {
          console.error('Location send error:', err.message);
        }
      }, 30000);

      // Send initial location immediately
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      await sendLocation(user.id, {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy,
        speed: loc.coords.speed,
        heading: loc.coords.heading,
      });
    } catch (err) {
      console.error('Start tracking error:', err.message);
    }
  };

  const stopLocationTracking = () => {
    if (locationInterval.current) {
      clearInterval(locationInterval.current);
      locationInterval.current = null;
    }
    setLocationEnabled(false);
  };

  const toggleAvailability = async (value) => {
    const newStatus = value ? 'available' : 'unavailable';
    setIsUpdating(true);

    try {
      await updateStatus(user.id, newStatus);
      setStatus(newStatus);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          stopLocationTracking();
          // Set status to offline before logout
          try {
            await updateStatus(user.id, 'offline');
          } catch (err) {
            // Ignore error on logout
          }
          logout();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* User Info */}
      <View style={styles.userCard}>
        <Text style={styles.userName}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={styles.userRole}>Technician</Text>
      </View>

      {/* Status Card */}
      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Your Status</Text>
        <Text style={[styles.statusText, { color: STATUS_COLORS[status] }]}>
          {STATUS_LABELS[status]}
        </Text>
        <Switch
          trackColor={{ false: '#ccc', true: '#4caf50' }}
          thumbColor={isAvailable ? '#fff' : '#f4f3f4'}
          onValueChange={toggleAvailability}
          value={isAvailable}
          disabled={isUpdating}
          accessibilityLabel="Toggle availability status"
        />
        {isUpdating && <Text style={styles.updatingText}>Updating...</Text>}
      </View>

      {/* GPS Info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>GPS Tracking</Text>
        <View style={styles.gpsStatus}>
          <View
            style={[styles.gpsDot, { backgroundColor: locationEnabled ? '#4caf50' : '#9e9e9e' }]}
          />
          <Text style={styles.infoText}>
            {locationEnabled
              ? 'Active - sending location every 30s'
              : 'Inactive - toggle available to start'}
          </Text>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
        accessibilityRole="button"
        accessibilityLabel="Sign out"
      >
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  userCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  userRole: {
    fontSize: 14,
    color: '#aaa',
    marginTop: 4,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  updatingText: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1a1a2e',
  },
  gpsStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 'auto',
  },
  logoutText: {
    color: '#dc2626',
    fontSize: 15,
    fontWeight: '500',
  },
});
