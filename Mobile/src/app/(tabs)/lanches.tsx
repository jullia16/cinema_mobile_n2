import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { foodsApi } from '../../api/services';
import { Button, Chip, EmptyState, ErrorState, Loading } from '../../components/ui';
import { useCart } from '../../context/CartContext';
import { formatMoney } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';

const CATEGORY_EMOJI: Record<string, string> = {
  Combo: '🍿🥤',
  Pipoca: '🍿',
  Bebida: '🥤',
  Doce: '🍫',
  Salgado: '🌭',
};

// combos primeiro
const CATEGORY_ORDER = ['Combo', 'Pipoca', 'Bebida', 'Doce', 'Salgado'];

export default function FoodsScreen() {
  const router = useRouter();
  const cart = useCart();
  const [category, setCategory] = useState<string | null>(null);

  const { data, error, loading, refreshing, refresh, retry } = useApi(async () => {
    const foods = await foodsApi.list();
    // categorias desconhecidas vão para o fim
    const rank = (category: string) => {
      const i = CATEGORY_ORDER.indexOf(category);
      return i === -1 ? CATEGORY_ORDER.length : i;
    };
    return foods
      .filter((f) => f.available)
      .sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name));
  });

  const categories = useMemo(() => {
    const present = new Set((data ?? []).map((f) => f.category));
    return CATEGORY_ORDER.filter((c) => present.has(c)).concat([...present].filter((c) => !CATEGORY_ORDER.includes(c)));
  }, [data]);

  const filtered = useMemo(() => (data ?? []).filter((f) => !category || f.category === category), [data, category]);

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={filtered}
        keyExtractor={(f) => String(f.id)}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: cart.count ? 110 : spacing.lg, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          categories.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
              <Chip label="Todos" active={!category} onPress={() => setCategory(null)} />
              {categories.map((c) => (
                <Chip key={c} label={c === 'Combo' ? 'Combos' : c} active={category === c} onPress={() => setCategory(category === c ? null : c)} />
              ))}
            </ScrollView>
          ) : undefined
        }
        ListEmptyComponent={<EmptyState emoji="🍿" title="Nenhum lanche disponível" />}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        renderItem={({ item }) => {
          const qty = cart.quantityOf(item.id);
          return (
            <View style={[styles.card, item.category === 'Combo' && styles.combo]}>
              <Text style={styles.emoji}>{CATEGORY_EMOJI[item.category] ?? '🍽️'}</Text>
              <View style={{ flex: 1 }}>
                {item.category === 'Combo' ? <Text style={styles.comboTag}>COMBO</Text> : null}
                <Text style={styles.name}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.description} numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}
                <Text style={styles.price}>{formatMoney(item.price)}</Text>
              </View>
              {qty === 0 ? (
                <Pressable style={styles.addButton} onPress={() => cart.add(item)} accessibilityLabel={`Adicionar ${item.name}`}>
                  <Text style={styles.addText}>Adicionar</Text>
                </Pressable>
              ) : (
                <View style={styles.stepper}>
                  <Pressable style={styles.stepButton} onPress={() => cart.remove(item.id)} accessibilityLabel="Remover um">
                    <Text style={styles.stepText}>−</Text>
                  </Pressable>
                  <Text style={styles.qty}>{qty}</Text>
                  <Pressable style={styles.stepButton} onPress={() => cart.add(item)} accessibilityLabel="Adicionar um">
                    <Text style={styles.stepText}>+</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      {cart.count > 0 ? (
        <View style={styles.footer}>
          <Button
            title={`Ver pedido · ${cart.count} ${cart.count === 1 ? 'item' : 'itens'} · ${formatMoney(cart.total)}`}
            onPress={() => router.push('/carrinho')}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
  combo: { borderColor: colors.accent },
  comboTag: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  emoji: { fontSize: 30, width: 48, textAlign: 'center' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  description: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  price: { color: colors.text, fontWeight: '800', marginTop: spacing.xs },
  addButton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  addText: { color: colors.primaryText, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
  stepButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: colors.text, fontSize: 20, fontWeight: '700' },
  qty: { color: colors.text, fontWeight: '800', minWidth: 20, textAlign: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
