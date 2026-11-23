import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ordersApi, ticketsApi } from '../../api/services';
import { EmptyState, ErrorState, Loading } from '../../components/ui';
import { formatDateTime, formatMoney, formatSessionDate } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';
import type { FoodOrder, TicketWithSession } from '../../types';

type Tab = 'ingressos' | 'lanches';

export default function PurchasesScreen() {
  const [tab, setTab] = useState<Tab>('ingressos');
  const { data, error, loading, refreshing, refresh, retry } = useApi(async () => {
    const [tickets, orders] = await Promise.all([ticketsApi.mine(), ordersApi.mine()]);
    return { tickets, orders };
  });

  if (loading) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;

  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.segmented}>
        {(['ingressos', 'lanches'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.segment, tab === t && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === t && { color: colors.primaryText }]}>
              {t === 'ingressos' ? `🎟️ Ingressos (${data?.tickets.length ?? 0})` : `🍿 Lanches (${data?.orders.length ?? 0})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'ingressos' ? (
        <FlatList
          data={data?.tickets ?? []}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={styles.list}
          refreshControl={refreshControl}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={<EmptyState emoji="🎟️" title="Você ainda não comprou ingressos" subtitle="Escolha uma sessão na aba Sessões." />}
          renderItem={({ item }) => <TicketCard ticket={item} />}
        />
      ) : (
        <FlatList
          data={data?.orders ?? []}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={styles.list}
          refreshControl={refreshControl}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={<EmptyState emoji="🍿" title="Nenhum pedido de lanche" subtitle="Peça combos na aba Lanches." />}
          renderItem={({ item }) => <OrderCard order={item} />}
        />
      )}
    </View>
  );
}

function TicketCard({ ticket }: { ticket: TicketWithSession }) {
  const past = new Date(ticket.session.date).getTime() < Date.now();
  return (
    <View style={[styles.ticket, past && { opacity: 0.55 }]}>
      <View style={{ flex: 1, padding: spacing.md }}>
        <Text style={styles.title}>{ticket.session.movie.title}</Text>
        <Text style={styles.meta}>{formatSessionDate(ticket.session.date)}</Text>
        <Text style={styles.meta}>
          Sala {ticket.session.room.number} · {ticket.type === 'MEIA' ? 'Meia-entrada' : 'Inteira'} · {formatMoney(ticket.price)}
        </Text>
        {past ? <Text style={[styles.meta, { fontStyle: 'italic' }]}>Sessão encerrada</Text> : null}
      </View>
      <View style={styles.stub}>
        <Text style={styles.stubLabel}>ASSENTO</Text>
        <Text style={styles.stubSeat}>{ticket.seatNumber}</Text>
      </View>
    </View>
  );
}

function OrderCard({ order }: { order: FoodOrder }) {
  return (
    <View style={styles.order}>
      <View style={styles.orderHeader}>
        <Text style={styles.title}>Pedido #{order.id}</Text>
        <Text style={styles.meta}>{formatDateTime(order.createdAt)}</Text>
      </View>
      {order.items.map((i) => (
        <View key={i.id} style={styles.orderItem}>
          <Text style={styles.itemText}>
            {i.quantity}× {i.name}
          </Text>
          <Text style={styles.itemText}>{formatMoney(i.unitPrice * i.quantity)}</Text>
        </View>
      ))}
      <View style={[styles.orderItem, styles.orderTotal]}>
        <Text style={styles.title}>Total</Text>
        <Text style={styles.title}>{formatMoney(order.total)}</Text>
      </View>
      <Text style={styles.pickup}>Retire no balcão da bomboniere apresentando o número do pedido.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    margin: spacing.lg,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
  },
  segment: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, fontWeight: '700' },
  list: { padding: spacing.lg, flexGrow: 1 },
  ticket: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  stub: {
    width: 84,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    borderStyle: 'dashed',
  },
  stubLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  stubSeat: { color: colors.accent, fontSize: 28, fontWeight: '800' },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.textMuted, marginTop: 2, fontSize: 13 },
  order: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  orderHeader: { marginBottom: spacing.sm },
  orderItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  orderTotal: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.sm, paddingTop: spacing.sm },
  itemText: { color: colors.text },
  pickup: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
});
