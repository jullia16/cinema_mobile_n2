import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { moviesApi, sessionsApi } from '../../api/services';
import { ErrorState, Loading, Poster, RatingBadge } from '../../components/ui';
import { dayKey, formatDayHeader, formatDuration, formatMoney, formatTime, ratingLabel } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';
import type { Session } from '../../types';

export default function MovieScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const movieId = Number(id);
  const router = useRouter();

  const { data, error, loading, refreshing, refresh, retry } = useApi(async () => {
    const [movie, sessions] = await Promise.all([moviesApi.get(movieId), sessionsApi.list()]);
    const now = Date.now();
    const days = new Map<string, { title: string; sessions: Session[] }>();
    for (const s of sessions) {
      if (s.movieId !== movieId || new Date(s.date).getTime() <= now) continue;
      const key = dayKey(s.date);
      if (!days.has(key)) days.set(key, { title: formatDayHeader(s.date), sessions: [] });
      days.get(key)!.sessions.push(s);
    }
    return { movie, days: [...days.values()] };
  });

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;
  if (!data) return null;

  const { movie, days } = data;

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <Stack.Screen options={{ title: movie.title }} />

      <View style={styles.header}>
        <Poster title={movie.title} size="lg" />
        <View style={{ flex: 1, marginLeft: spacing.lg }}>
          <Text style={styles.title}>{movie.title}</Text>
          <View style={styles.row}>
            <RatingBadge rating={movie.rating} />
            <Text style={styles.meta}>{ratingLabel(movie.rating)}</Text>
          </View>
          <Text style={styles.meta}>🎭 {movie.genre}</Text>
          <Text style={styles.meta}>⏱️ {formatDuration(movie.duration)}</Text>
        </View>
      </View>

      {movie.description ? (
        <>
          <Text style={styles.section}>Sinopse</Text>
          <Text style={styles.description}>{movie.description}</Text>
        </>
      ) : null}

      <Text style={styles.section}>Sessões</Text>
      {days.length === 0 ? (
        <Text style={styles.description}>Nenhuma sessão disponível para este filme no momento.</Text>
      ) : (
        days.map((day) => (
          <View key={day.title} style={{ marginBottom: spacing.lg }}>
            <Text style={styles.day}>{day.title}</Text>
            <View style={styles.times}>
              {day.sessions.map((s) => {
                const free = s.room.capacity - s.tickets.length;
                return (
                  <Pressable
                    key={s.id}
                    disabled={free <= 0}
                    onPress={() => router.push(`/sessao/${s.id}`)}
                    style={({ pressed }) => [styles.time, free <= 0 && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={styles.timeText}>{formatTime(s.date)}</Text>
                    <Text style={styles.timeMeta}>Sala {s.room.number}</Text>
                    <Text style={styles.timeMeta}>{free > 0 ? formatMoney(s.price) : 'Esgotada'}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  meta: { color: colors.textMuted, marginTop: 2 },
  section: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: spacing.xl, marginBottom: spacing.sm },
  description: { color: colors.textMuted, lineHeight: 21 },
  day: { color: colors.text, fontWeight: '700', marginBottom: spacing.sm, textTransform: 'capitalize' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  time: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    minWidth: 88,
  },
  timeText: { color: colors.text, fontSize: 17, fontWeight: '800' },
  timeMeta: { color: colors.textMuted, fontSize: 12 },
});
