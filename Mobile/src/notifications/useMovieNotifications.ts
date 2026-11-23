import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { notificationsApi } from '../api/services';

/**
 * Fluxo das notificações de filmes novos:
 *
 *   Admin cadastra filme (web) → Backend publica no tópico Kafka "cinema.movies.created"
 *   → consumidor Kafka no backend grava a notificação → este hook busca as novas
 *   em /notifications e mostra uma notificação local no celular.
 *
 * Push remoto não funciona no Expo Go (Android, SDK 53+), por isso o app consulta a API
 * a cada POLL_INTERVAL enquanto está aberto e sempre que volta para o primeiro plano.
 */
const POLL_INTERVAL_MS = 15_000;
const LAST_SEEN_KEY = 'cineapp.lastNotificationId';
const CHANNEL_ID = 'filmes';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function setupPermissions() {
  // no Android 13+ o pedido de permissão só aparece depois que existe um canal
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Filmes novos',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export function useMovieNotifications(enabled: boolean, onNew?: () => void) {
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let running = false;
    let canNotify = false;

    const check = async () => {
      if (running) return;
      running = true;
      try {
        const stored = await SecureStore.getItemAsync(LAST_SEEN_KEY);
        const lastSeen = stored ? Number(stored) : null;

        const fresh = await notificationsApi.list(lastSeen ?? 0);
        if (cancelled) return;
        if (fresh.length === 0) {
          // ainda não há nenhuma notificação: o ponto de partida é 0
          if (lastSeen === null) await SecureStore.setItemAsync(LAST_SEEN_KEY, '0');
          return;
        }

        const newestId = Math.max(...fresh.map((n) => n.id));
        await SecureStore.setItemAsync(LAST_SEEN_KEY, String(newestId));

        // primeira execução no aparelho: só marca o ponto de partida, sem disparar o histórico
        if (lastSeen === null) return;

        onNewRef.current?.();
        if (!canNotify) return;
        // as mais antigas primeiro; no máximo 3 para não inundar a tela
        for (const n of [...fresh].reverse().slice(-3)) {
          await Notifications.scheduleNotificationAsync({
            content: { title: n.title, body: n.body, data: { movieId: n.movieId } },
            trigger: null,
          });
        }
      } catch {
        // sem rede ou API fora do ar: tenta de novo no próximo ciclo
      } finally {
        running = false;
      }
    };

    (async () => {
      try {
        canNotify = await setupPermissions();
      } catch {
        canNotify = false;
      }
      void check();
    })();

    const interval = setInterval(check, POLL_INTERVAL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });

    return () => {
      cancelled = true;
      clearInterval(interval);
      sub.remove();
    };
  }, [enabled]);
}

/** Abre o filme quando o usuário toca na notificação. */
export function useNotificationTap(onMovie: (movieId: number) => void) {
  const handlerRef = useRef(onMovie);
  handlerRef.current = onMovie;

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const movieId = response.notification.request.content.data?.movieId;
      if (typeof movieId === 'number') handlerRef.current(movieId);
    });
    return () => sub.remove();
  }, []);
}
