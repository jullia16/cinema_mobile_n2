import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { sessionsApi } from '../../api/services';
import { EmptyState, ErrorState, Loading, RatingBadge } from '../../components/ui';
import { dayKey, formatDayHeader, formatMoney, formatTime } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';
import type { Session } from '../../types';

export default function SessionsScreen() {
  const router = useRouter();
  const { data, error, loading, refreshing, refresh, retry } = useApi(async () => {
    const sessions = await sessionsApi.list();
    const now = Date.now();
    const sections = new Map<string, { title: string; data: Session[] }>();
    for (const s of sessions) {
      if (new Date(s.date).getTime() <= now) continue; // só sessões futuras
      const key = dayKey(s.date);
      if (!sections.has(key)) sections.set(key, { title: formatDayHeader(s.date), data: [] });
      sections.get(key)!.data.push(s);
    }
    return [...sections.values()];
  });

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  return (
    <SectionList
      sections={data ?? []}
      keyExtractor={(s) => String(s.id)}
      contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
      stickySectionHeadersEnabled={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ListEmptyComponent={<EmptyState emoji="🕒" title="Nenhuma sessão programada" subtitle="Volte mais tarde!" />}
      renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      renderItem={({ item }) => {
        const free = item.room.capacity - item.tickets.length;
        return (
          <Pressable
            disabled={free <= 0}
            onPress={() => router.push(`/sessao/${item.id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }, free <= 0 && { opacity: 0.5 }]}
          >
            <View style={styles.time}>
              <Text style={styles.timeText}>{formatTime(item.date)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.movie.title}
                </Text>
                <RatingBadge rating={item.movie.rating} />
              </View>
              <Text style={styles.meta}>
                Sala {item.room.number}
                {item.room.name ? ` · ${item.room.name}` : ''} · {formatMoney(item.price)}
              </Text>
              <Text style={[styles.meta, { color: free > 10 ? colors.success : free > 0 ? colors.accent : colors.danger }]}>
                {free > 0 ? `${free} lugares livres` : 'Esgotada'}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  day: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'capitalize',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  time: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  timeText: { color: colors.text, fontWeight: '800', fontSize: 16 },
  title: { color: colors.text, fontWeight: '700', fontSize: 16, flexShrink: 1 },
  meta: { color: colors.textMuted, marginTop: 2, fontSize: 13 },
  chevron: { color: colors.textMuted, fontSize: 28 },
});
