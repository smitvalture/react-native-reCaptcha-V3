import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  ReCaptchaProvider,
  isReCaptchaError,
  useReCaptcha,
} from '@valture/react-native-recaptcha-v3';

const SITE_KEY = process.env.EXPO_PUBLIC_RECAPTCHA_SITE_KEY ?? '';
const BASE_URL =
  process.env.EXPO_PUBLIC_RECAPTCHA_BASE_URL ?? 'https://example.com';

type LogEntry = { id: number; ok: boolean; title: string; detail: string };

export default function App() {
  return (
    <ReCaptchaProvider siteKey={SITE_KEY} baseUrl={BASE_URL} testMode={__DEV__}>
      <StatusBar style="light" />
      <Demo />
    </ReCaptchaProvider>
  );
}

function Demo() {
  const { getToken, isReady, reset } = useReCaptcha();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const nextId = useRef(0);

  // The hook's isReady() is a plain function; poll it for the status pill.
  useEffect(() => {
    const id = setInterval(() => setReady(isReady()), 500);
    return () => clearInterval(id);
  }, [isReady]);

  const push = useCallback((entry: Omit<LogEntry, 'id'>) => {
    setLog((prev) =>
      [{ id: nextId.current++, ...entry }, ...prev].slice(0, 20)
    );
  }, []);

  const run = useCallback(
    async (label: string, fn: () => Promise<string>) => {
      setBusy(true);
      const started = Date.now();
      try {
        const token = await fn();
        push({
          ok: true,
          title: `${label} · ${Date.now() - started} ms`,
          detail: `${token.slice(0, 48)}…`,
        });
      } catch (e) {
        push({
          ok: false,
          title: `${label} · ${isReCaptchaError(e) ? e.code : 'Error'}`,
          detail: e instanceof Error ? e.message : String(e),
        });
      } finally {
        setBusy(false);
      }
    },
    [push]
  );

  const getLoginToken = () => run('login', () => getToken('login'));

  const getAbortedToken = () =>
    run('abort after 50 ms', () => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 50);
      return getToken('checkout', { signal: controller.signal });
    });

  const doReset = async () => {
    await reset();
    push({ ok: true, title: 'reset', detail: 'WebView reloaded' });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>@valture/react-native-recaptcha-v3</Text>
        <Text style={styles.title}>Invisible reCAPTCHA v3</Text>
        <Text style={styles.subtitle}>
          Provider + useReCaptcha hook, typed error codes and AbortSignal.
        </Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardLabel}>Status</Text>
            <View
              style={[styles.pill, ready ? styles.pillOk : styles.pillWait]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: ready ? '#34D399' : '#FBBF24' },
                ]}
              />
              <Text style={styles.pillText}>{ready ? 'Ready' : 'Loading'}</Text>
            </View>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            baseUrl {BASE_URL}
          </Text>
          {!SITE_KEY && (
            <Text style={styles.warning}>
              Set EXPO_PUBLIC_RECAPTCHA_SITE_KEY in example/.env to get real
              tokens.
            </Text>
          )}
        </View>

        <Pressable
          onPress={getLoginToken}
          disabled={busy}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText}>Get token</Text>
          )}
        </Pressable>

        <View style={styles.row}>
          <Pressable
            onPress={getAbortedToken}
            style={({ pressed }) => [
              styles.secondary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryText}>Abort demo</Text>
          </Pressable>
          <View style={styles.gap} />
          <Pressable
            onPress={doReset}
            style={({ pressed }) => [
              styles.secondary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryText}>Reset</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>Activity</Text>
        {log.length === 0 && <Text style={styles.meta}>No requests yet.</Text>}
        {log.map((entry) => (
          <View key={entry.id} style={styles.logItem}>
            <View
              style={[
                styles.logBar,
                { backgroundColor: entry.ok ? '#34D399' : '#F87171' },
              ]}
            />
            <View style={styles.flex}>
              <Text style={styles.logTitle}>{entry.title}</Text>
              <Text style={styles.logDetail} numberOfLines={2}>
                {entry.detail}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B1020', overflow: 'hidden' },
  glowTop: {
    position: 'absolute',
    top: -160,
    right: -120,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: '#4F46E5',
    opacity: 0.35,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -180,
    left: -140,
    width: 380,
    height: 380,
    borderRadius: 190,
    backgroundColor: '#0EA5E9',
    opacity: 0.18,
  },
  content: { padding: 24, paddingTop: 88, paddingBottom: 48 },
  eyebrow: {
    color: '#818CF8',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  title: { color: '#F8FAFC', fontSize: 30, fontWeight: '800', marginTop: 8 },
  subtitle: { color: '#94A3B8', fontSize: 15, lineHeight: 21, marginTop: 8 },
  card: {
    marginTop: 28,
    padding: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardLabel: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillOk: { backgroundColor: 'rgba(52,211,153,0.15)' },
  pillWait: { backgroundColor: 'rgba(251,191,36,0.15)' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  pillText: { color: '#F8FAFC', fontSize: 13, fontWeight: '600' },
  meta: { color: '#64748B', fontSize: 13, marginTop: 10 },
  warning: { color: '#FBBF24', fontSize: 13, marginTop: 10, lineHeight: 18 },
  primary: {
    marginTop: 24,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    shadowColor: '#4F46E5',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginBottom: 12,
  },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  secondary: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  secondaryText: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  gap: { width: 12 },
  section: { color: '#E2E8F0', fontSize: 16, fontWeight: '700', marginTop: 32 },
  logItem: {
    flexDirection: 'row',
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  logBar: { width: 3, borderRadius: 2, marginRight: 12 },
  flex: { flex: 1 },
  logTitle: { color: '#F1F5F9', fontSize: 14, fontWeight: '600' },
  logDetail: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    fontFamily: 'Courier',
  },
});
