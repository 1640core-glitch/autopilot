import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSettingsStore } from '@/src/store/settings';
import { executeQuery } from '@/src/api/client';

export default function SettingsScreen() {
  const {
    apiUrl, apiUser, apiPass, defaultWorkingDir,
    setApiUrl, setApiUser, setApiPass, setDefaultWorkingDir,
    saveSettings,
  } = useSettingsStore();

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await executeQuery<Record<string, string>[]>('SELECT 1 as ok');
      if (result.success) {
        setTestResult({ ok: true, message: 'Connection successful!' });
      } else {
        setTestResult({ ok: false, message: result.error || 'Unknown error' });
      }
    } catch (e) {
      setTestResult({ ok: false, message: e instanceof Error ? e.message : 'Connection failed' });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    await saveSettings();
    Alert.alert('Saved', 'Settings saved successfully.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>API Connection</Text>

      <Text style={styles.label}>API URL</Text>
      <TextInput
        style={styles.input}
        value={apiUrl}
        onChangeText={setApiUrl}
        placeholder="https://..."
        placeholderTextColor="#555"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      <Text style={styles.label}>Username</Text>
      <TextInput
        style={styles.input}
        value={apiUser}
        onChangeText={setApiUser}
        placeholder="Username"
        placeholderTextColor="#555"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        value={apiPass}
        onChangeText={setApiPass}
        placeholder="Password"
        placeholderTextColor="#555"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Defaults</Text>

      <Text style={styles.label}>Working Directory</Text>
      <TextInput
        style={styles.input}
        value={defaultWorkingDir}
        onChangeText={setDefaultWorkingDir}
        placeholder="/path/to/project"
        placeholderTextColor="#555"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Pressable
        style={[styles.btn, styles.btnPrimary]}
        onPress={handleSave}
      >
        <Text style={styles.btnText}>Save Settings</Text>
      </Pressable>

      <Pressable
        style={[styles.btn, styles.btnSecondary, testing && { opacity: 0.5 }]}
        onPress={handleTestConnection}
        disabled={testing}
      >
        <Text style={styles.btnSecondaryText}>
          {testing ? 'Testing...' : 'Test Connection'}
        </Text>
      </Pressable>

      {testResult && (
        <View style={[styles.resultBox, testResult.ok ? styles.resultOk : styles.resultError]}>
          <Text style={[styles.resultText, { color: testResult.ok ? '#4ade80' : '#f87171' }]}>
            {testResult.message}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  content: {
    padding: 20,
    paddingBottom: 60,
  },
  sectionTitle: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  label: {
    color: '#aaa',
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1e1e2e',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#e0e0e0',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#2e2e3e',
    marginBottom: 16,
  },
  btn: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnPrimary: {
    backgroundColor: '#7c5bf5',
  },
  btnSecondary: {
    backgroundColor: '#1e1e2e',
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  btnSecondaryText: {
    color: '#aaa',
    fontWeight: '600',
    fontSize: 15,
  },
  resultBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  resultOk: {
    backgroundColor: 'rgba(74, 222, 128, 0.1)',
    borderColor: 'rgba(74, 222, 128, 0.3)',
  },
  resultError: {
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    borderColor: 'rgba(248, 113, 113, 0.3)',
  },
  resultText: {
    fontSize: 13,
  },
});
