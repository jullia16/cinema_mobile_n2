import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { notificationsApi } from '../../api/services';
import { EmptyState, ErrorState, Loading } from '../../components/ui';
import { formatDateTime } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';

/** Alert.alert com botões não aparece na web, então usa window.confirm lá. */
function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

function showError(message: string) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert('Não foi possível excluir', message);
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { data, error, loading, refreshing, refresh, retry, setData } = useApi(() => notificationsApi.list());
  const [busy, setBusy] = useState(false);

  const deleteOne = (id: number) => {
    confirmAction('Excluir aviso', 'Deseja excluir este aviso?', 'Excluir', async () => {
      const previous = data;
      setData((list) => list?.filter((n) => n.id !== id) ?? null); // remove na hora
      try {
        await notificationsApi.remove(id);
      } catch (err) {
        setData(previous);
        showError(errorMessage(err));
      }
    });
  };

  const deleteAll = () => {
    confirmAction('Limpar avisos', 'Deseja excluir todos os avisos?', 'Excluir todos', async () => {
      setBusy(true);
      try {
        await notificationsApi.removeAll();
        setData([]);
      } catch (err) {
        showError(errorMessage(err));
      } finally {
        setBusy(false);
      }
    });
  };

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  const items = data ?? [];

  return (
    <FlatList
      data={items}
      keyExtractor={(n) => String(n.id)}
      contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      ListHeaderComponent={
        items.length > 0 ? (
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Excluir todos os avisos"
              disabled={busy}
              onPress={deleteAll}
              hitSlop={8}
              style={({ pressed }) => [styles.clearAll, (pressed || busy) && { opacity: 0.6 }]}
            >
              <Text style={styles.clearAllText}>{busy ? 'Excluindo…' : 'Limpar todos'}</Text>
            </Pressable>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        <EmptyState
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
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Excluir aviso ${item.title}`}
            hitSlop={8}
            onPress={() => deleteOne(item.id)}
            style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.deleteText}>Excluir</Text>
          </Pressable>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: spacing.md },
  clearAll: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  clearAllText: { color: colors.primary, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 15 },
  body: { color: colors.textMuted, marginTop: 2 },
  date: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  deleteButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  deleteText: { color: colors.primary, fontWeight: '600', fontSize: 13 },
});
