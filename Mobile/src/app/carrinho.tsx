import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../api/client';
import { ordersApi } from '../api/services';
import { Button, EmptyState } from '../components/ui';
import { useCart } from '../context/CartContext';
import { formatMoney } from '../format';
import { colors, radius, spacing } from '../theme';

export default function CartScreen() {
  const router = useRouter();
  const cart = useCart();
  const [submitting, setSubmitting] = useState(false);

  if (cart.items.length === 0) {
    return <EmptyState emoji="🛒" title="Seu pedido está vazio" subtitle="Adicione lanches e combos na aba Lanches." />;
  }

  const checkout = async () => {
    setSubmitting(true);
    try {
      const order = await ordersApi.create(cart.items.map((i) => ({ foodId: i.food.id, quantity: i.quantity })));
      cart.clear();
      Alert.alert(
        'Pedido confirmado! 🍿',
        `Pedido #${order.id} · ${formatMoney(order.total)}\nRetire no balcão da bomboniere.`,
        [{ text: 'Ver pedidos', onPress: () => router.dismissTo('/compras') }],
      );
    } catch (err) {
      Alert.alert('Não foi possível finalizar', errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        {cart.items.map(({ food, quantity }) => (
          <View key={food.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{food.name}</Text>
              <Text style={styles.meta}>{formatMoney(food.price)} cada</Text>
            </View>
            <View style={styles.stepper}>
              <Pressable style={styles.stepButton} onPress={() => cart.remove(food.id)} accessibilityLabel="Remover um">
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.qty}>{quantity}</Text>
              <Pressable style={styles.stepButton} onPress={() => cart.add(food)} accessibilityLabel="Adicionar um">
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.subtotal}>{formatMoney(food.price * quantity)}</Text>
          </View>
        ))}

        <Pressable onPress={() => router.back()} style={{ paddingVertical: spacing.md }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>+ Adicionar mais itens</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.total}>{formatMoney(cart.total)}</Text>
        </View>
        <Text style={styles.note}>Após confirmar, retire seu pedido no balcão da bomboniere.</Text>
        <Button title="Confirmar pedido" onPress={checkout} loading={submitting} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  name: { color: colors.text, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 13 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
  stepButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: colors.text, fontSize: 20, fontWeight: '700' },
  qty: { color: colors.text, fontWeight: '800', minWidth: 20, textAlign: 'center' },
  subtotal: { color: colors.text, fontWeight: '700', minWidth: 76, textAlign: 'right' },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalLabel: { color: colors.textMuted, fontSize: 16 },
  total: { color: colors.text, fontSize: 24, fontWeight: '800' },
  note: { color: colors.textMuted, fontSize: 12, marginVertical: spacing.sm },
});
