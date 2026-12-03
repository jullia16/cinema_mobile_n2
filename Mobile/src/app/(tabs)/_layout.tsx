import { Redirect, Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Text } from 'react-native';
import { Loading } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useMovieNotifications, useNotificationTap } from '../../notifications/useMovieNotifications';
import { colors, radius, spacing } from '../../theme';

function LogoutButton() {
  const { logout, user } = useAuth();
  const { clear } = useCart();

  const signOut = () => {
    clear();
    void logout(); // sem usuário, o layout redireciona para /login
  };

  const confirmSignOut = () => {
    const message = `Deseja sair da conta ${user?.email ?? ''}?`;
    // Alert.alert com botões não aparece na web
    if (Platform.OS === 'web') {
      if (window.confirm(message)) signOut();
      return;
    }
    Alert.alert('Sair', message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sair da conta"
      hitSlop={8}
      onPress={confirmSignOut}
      style={({ pressed }) => ({
        marginRight: spacing.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ color: colors.primary, fontWeight: '700' }}>Sair</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  useMovieNotifications(!!user, () => setUnread((n) => n + 1));
  useNotificationTap((movieId) => router.push(`/filme/${movieId}`));

  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <LogoutButton />,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        // abas só com texto, sem ícone
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Filmes',
          headerTitle: `Olá, ${user.name?.split(' ')[0] ?? 'cinéfilo'}`,
        }}
      />
      <Tabs.Screen name="sessoes" options={{ title: 'Sessões' }} />
      <Tabs.Screen name="lanches" options={{ title: 'Lanches' }} />
      <Tabs.Screen name="compras" options={{ title: 'Compras', headerTitle: 'Minhas compras' }} />
      <Tabs.Screen
        name="avisos"
        options={{
          title: 'Avisos',
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
        listeners={{ focus: () => setUnread(0) }}
      />
    </Tabs>
  );
}
