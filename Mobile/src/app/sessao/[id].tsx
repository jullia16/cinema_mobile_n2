import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { sessionsApi, ticketsApi } from '../../api/services';
import { Button, ErrorState, Loading } from '../../components/ui';
import { formatMoney, formatSessionDate } from '../../format';
import { useApi } from '../../hooks/useApi';
import { colors, radius, spacing } from '../../theme';
import type { TicketType } from '../../types';

const SEATS_PER_ROW = 10;
const MAX_SEATS = 10;

export default function SeatSelectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data: session, error, loading, retry, setData } = useApi(() => sessionsApi.get(Number(id)));
  // assento → tipo escolhido
  const [selected, setSelected] = useState<Map<number, TicketType>>(new Map());
  const [buying, setBuying] = useState(false);

  const taken = useMemo(() => new Set(session?.tickets.map((t) => t.seatNumber)), [session]);

  if (loading) return <Loading />;
  if (error && !session) return <ErrorState message={error} onRetry={retry} />;
  if (!session) return null;

  const isPast = new Date(session.date).getTime() <= Date.now();
  const seatSize = Math.min(34, Math.floor((width - spacing.lg * 2 - (SEATS_PER_ROW - 1) * 6) / SEATS_PER_ROW));
  const seats = Array.from({ length: session.room.capacity }, (_, i) => i + 1);
  const rows: number[][] = [];
  for (let i = 0; i < seats.length; i += SEATS_PER_ROW) rows.push(seats.slice(i, i + SEATS_PER_ROW));

  const priceOf = (type: TicketType) => (type === 'MEIA' ? session.price / 2 : session.price);
  const chosen = [...selected.entries()].sort(([a], [b]) => a - b);
  const total = chosen.reduce((sum, [, type]) => sum + priceOf(type), 0);

  const toggleSeat = (seat: number) => {
    if (!selected.has(seat) && selected.size >= MAX_SEATS) {
      Alert.alert('Limite atingido', `Você pode comprar até ${MAX_SEATS} ingressos por vez.`);
      return;
    }
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(seat)) next.delete(seat);
      else next.set(seat, 'INTEIRA');
      return next;
    });
  };

  const setType = (seat: number, type: TicketType) =>
    setSelected((prev) => new Map(prev).set(seat, type));

  const buy = () => {
    const meias = chosen.filter(([, t]) => t === 'MEIA').length;
    Alert.alert(
      'Confirmar compra',
      `${session.movie.title}\n${formatSessionDate(session.date)} · Sala ${session.room.number}\n` +
        `Assentos: ${chosen.map(([s]) => s).join(', ')}\n` +
        (meias ? `\nLembre-se de apresentar documento que comprove o direito à meia-entrada.\n` : '') +
        `\nTotal: ${formatMoney(total)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Comprar',
          onPress: async () => {
            setBuying(true);
            try {
              await ticketsApi.buy(
                session.id,
                chosen.map(([seatNumber, type]) => ({ seatNumber, type })),
              );
              setSelected(new Map());
              Alert.alert('Compra confirmada! 🎉', 'Seus ingressos estão em Minhas compras.', [
                { text: 'Ver ingressos', onPress: () => router.dismissTo('/compras') },
              ]);
            } catch (err) {
              Alert.alert('Não foi possível comprar', errorMessage(err));
              // atualiza o mapa: alguém pode ter comprado o mesmo lugar
              try {
                const fresh = await sessionsApi.get(session.id);
                setData(fresh);
                const nowTaken = new Set(fresh.tickets.map((t) => t.seatNumber));
                setSelected((prev) => new Map([...prev].filter(([s]) => !nowTaken.has(s))));
              } catch {
                // mantém o estado atual
              }
            } finally {
              setBuying(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }}>
        <Text style={styles.title}>{session.movie.title}</Text>
        <Text style={styles.meta}>
          {formatSessionDate(session.date)} · Sala {session.room.number}
          {session.room.name ? ` (${session.room.name})` : ''}
        </Text>
        <Text style={styles.meta}>
          Inteira {formatMoney(session.price)} · Meia {formatMoney(session.price / 2)}
        </Text>

        {isPast ? <Text style={styles.warning}>Esta sessão já aconteceu.</Text> : null}

        <View style={styles.screen}>
          <Text style={styles.screenText}>TELA</Text>
        </View>

        <View style={{ alignItems: 'center', gap: 6 }}>
          {rows.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
              {row.map((seat) => {
                const isTaken = taken.has(seat);
                const isSelected = selected.has(seat);
                return (
                  <Pressable
                    key={seat}
                    disabled={isTaken || isPast}
                    onPress={() => toggleSeat(seat)}
                    accessibilityLabel={`Assento ${seat}${isTaken ? ', ocupado' : isSelected ? ', selecionado' : ''}`}
                    style={[
                      styles.seat,
                      { width: seatSize, height: seatSize },
                      isTaken && styles.seatTaken,
                      isSelected && styles.seatSelected,
                    ]}
                  >
                    <Text style={[styles.seatText, isTaken && { color: '#7A3A40' }]}>{isTaken ? '✕' : seat}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.legend}>
          <Legend color={colors.seatFree} label="Livre" />
          <Legend color={colors.primary} label="Selecionado" />
          <Legend color={colors.seatTaken} label="Ocupado" />
        </View>

        {chosen.length > 0 ? (
          <View style={{ marginTop: spacing.xl }}>
            <Text style={styles.section}>Tipo de ingresso</Text>
            {chosen.map(([seat, type]) => (
              <View key={seat} style={styles.choice}>
                <Text style={styles.choiceSeat}>Assento {seat}</Text>
                <View style={styles.toggle}>
                  {(['INTEIRA', 'MEIA'] as const).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setType(seat, t)}
                      style={[styles.toggleOption, type === t && styles.toggleActive]}
                    >
                      <Text style={[styles.toggleText, type === t && { color: colors.primaryText }]}>
                        {t === 'INTEIRA' ? 'Inteira' : 'Meia'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.choicePrice}>{formatMoney(priceOf(type))}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.meta}>
            {chosen.length} {chosen.length === 1 ? 'ingresso' : 'ingressos'}
          </Text>
          <Text style={styles.total}>{formatMoney(total)}</Text>
        </View>
        <Button title="Comprar" onPress={buy} disabled={chosen.length === 0 || isPast} loading={buying} style={{ minWidth: 150 }} />
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: color }} />
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  meta: { color: colors.textMuted, marginTop: 2 },
  warning: { color: colors.danger, marginTop: spacing.md, fontWeight: '600' },
  screen: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.xl,
    borderTopWidth: 4,
    borderTopColor: colors.textMuted,
    borderRadius: 40,
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  screenText: { color: colors.textMuted, fontSize: 11, letterSpacing: 6 },
  seat: {
    backgroundColor: colors.seatFree,
    borderRadius: 6,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatTaken: { backgroundColor: colors.seatTaken },
  seatSelected: { backgroundColor: colors.primary },
  seatText: { color: colors.text, fontSize: 10, fontWeight: '700' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.lg },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: spacing.sm },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    paddingLeft: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  choiceSeat: { color: colors.text, fontWeight: '700', width: 86 },
  choicePrice: { color: colors.text, fontWeight: '700', marginLeft: 'auto' },
  toggle: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, padding: 2 },
  toggleOption: { paddingVertical: 6, paddingHorizontal: spacing.md, borderRadius: radius.sm },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { color: colors.textMuted, fontWeight: '700', fontSize: 13 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  total: { color: colors.text, fontSize: 22, fontWeight: '800' },
});
