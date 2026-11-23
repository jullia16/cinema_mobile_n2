import { useRouter } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { notificationsApi } from '../../api/services';
import { EmptyState, ErrorState, Loading } from '../../components/ui';
import { formatDateTime } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const { data, error, loading, refreshing, refresh, retry } = useApi(() => notificationsApi.list());

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(n) => String(n.id)}
      contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      ListEmptyComponent={
        <EmptyState
          emoji="🔔"
          title="Nenhum aviso por enquanto"
          subtitle="Quando um filme novo entrar em cartaz, você recebe uma notificação aqui."
        />
      }
      renderItem={({ item }) => (
        <Pressable
          disabled={!item.movieId}
          onPress={() => item.movieId && router.push(`/filme/${item.movieId}`)}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.icon}>🎬</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: { fontSize: 26 },
  title: { color: colors.text, fontWeight: '700', fontSize: 15 },
  body: { color: colors.textMuted, marginTop: 2 },
  date: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
});
