import { Redirect, Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { Loading } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useMovieNotifications, useNotificationTap } from '../../notifications/useMovieNotifications';
import { colors, spacing } from '../../theme';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{emoji}</Text>;
}

function LogoutButton() {
  const { logout, user } = useAuth();
  const { clear } = useCart();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={{ paddingHorizontal: spacing.lg }}
      onPress={() =>
        Alert.alert('Sair', `Deseja sair da conta ${user?.email ?? ''}?`, [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Sair',
            style: 'destructive',
            onPress: () => {
              clear();
              void logout();
            },
          },
        ])
      }
    >
      <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Sair</Text>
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
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Filmes',
          headerTitle: `Olá, ${user.name?.split(' ')[0] ?? 'cinéfilo'} 👋`,
          tabBarIcon: ({ focused }) => <TabIcon emoji="🎬" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="sessoes"
        options={{ title: 'Sessões', tabBarIcon: ({ focused }) => <TabIcon emoji="🕒" focused={focused} /> }}
      />
      <Tabs.Screen
        name="lanches"
        options={{ title: 'Lanches', tabBarIcon: ({ focused }) => <TabIcon emoji="🍿" focused={focused} /> }}
      />
      <Tabs.Screen
        name="compras"
        options={{ title: 'Compras', headerTitle: 'Minhas compras', tabBarIcon: ({ focused }) => <TabIcon emoji="🎟️" focused={focused} /> }}
      />
      <Tabs.Screen
        name="avisos"
        options={{
          title: 'Avisos',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔔" focused={focused} />,
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
        listeners={{ focus: () => setUnread(0) }}
      />
    </Tabs>
  );
}
