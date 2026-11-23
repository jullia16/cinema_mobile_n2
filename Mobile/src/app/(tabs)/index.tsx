import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { moviesApi, sessionsApi } from '../../api/services';
import { Chip, EmptyState, ErrorState, Loading, Poster, RatingBadge } from '../../components/ui';
import { formatDuration } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';

export default function MoviesScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState<string | null>(null);

  const { data, error, loading, refreshing, refresh, retry } = useApi(async () => {
    const [movies, sessions] = await Promise.all([moviesApi.list(), sessionsApi.list()]);
    const now = Date.now();
    const upcoming = new Map<number, number>();
    for (const s of sessions) {
      if (new Date(s.date).getTime() > now) upcoming.set(s.movieId, (upcoming.get(s.movieId) ?? 0) + 1);
    }
    // filmes com sessão disponível aparecem primeiro
    const sorted = [...movies].sort(
      (a, b) => Number(upcoming.has(b.id)) - Number(upcoming.has(a.id)) || a.title.localeCompare(b.title),
    );
    return { movies: sorted, upcoming };
  });

  const genres = useMemo(
    () => [...new Set((data?.movies ?? []).map((m) => m.genre))].sort((a, b) => a.localeCompare(b)),
    [data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.movies ?? []).filter(
      (m) => (!genre || m.genre === genre) && (!term || m.title.toLowerCase().includes(term)),
    );
  }, [data, search, genre]);

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  return (
    <FlatList
      data={filtered}
      keyExtractor={(m) => String(m.id)}
      contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View style={{ marginBottom: spacing.md }}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="🔍  Buscar filme"
            placeholderTextColor={colors.textMuted}
            style={styles.search}
          />
          {genres.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
              <Chip label="Todos" active={!genre} onPress={() => setGenre(null)} />
              {genres.map((g) => (
                <Chip key={g} label={g} active={genre === g} onPress={() => setGenre(genre === g ? null : g)} />
              ))}
            </ScrollView>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <EmptyState emoji="🎞️" title="Nenhum filme encontrado" subtitle={search || genre ? 'Tente outro filtro.' : undefined} />
      }
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      renderItem={({ item }) => {
        const count = data?.upcoming.get(item.id) ?? 0;
        return (
          <Pressable
            onPress={() => router.push(`/filme/${item.id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
          >
            <Poster title={item.title} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <RatingBadge rating={item.rating} />
              </View>
              <Text style={styles.meta}>
                {item.genre} · {formatDuration(item.duration)}
              </Text>
              {item.description ? (
                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={[styles.sessions, { color: count ? colors.success : colors.textMuted }]}>
                {count ? `● ${count} ${count === 1 ? 'sessão disponível' : 'sessões disponíveis'}` : 'Sem sessões no momento'}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    fontSize: 15,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  title: { color: colors.text, fontSize: 17, fontWeight: '700', flex: 1 },
  meta: { color: colors.textMuted, marginTop: 2 },
  description: { color: colors.textMuted, marginTop: spacing.xs, fontSize: 13 },
  sessions: { marginTop: spacing.sm, fontSize: 13, fontWeight: '600' },
});
