import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function HomeScreen() {
  const [isAvailable, setIsAvailable] = useState(false);

  const toggleAvailability = (value) => {
    setIsAvailable(value);
    // TODO: Emit status change via Socket.IO
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Your Status</Text>
        <Text style={[styles.statusText, isAvailable ? styles.available : styles.unavailable]}>
          {isAvailable ? 'Available' : 'Unavailable'}
        </Text>
        <Switch
          trackColor={{ false: '#ccc', true: '#4caf50' }}
          thumbColor={isAvailable ? '#fff' : '#f4f3f4'}
          onValueChange={toggleAvailability}
          value={isAvailable}
          accessibilityLabel="Toggle availability status"
        />
      </View>
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>GPS Tracking</Text>
        <Text style={styles.infoText}>
          Location tracking will activate when you set your status to Available.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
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
  available: {
    color: '#4caf50',
  },
  unavailable: {
    color: '#f44336',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1a1a2e',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});
