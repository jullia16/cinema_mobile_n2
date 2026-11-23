import 'dotenv/config';
import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { Consumer, Kafka, logLevel, Producer } from 'kafkajs';

type MessageHandler = (payload: unknown) => Promise<void>;

interface Subscription {
  topic: string;
  groupId: string;
  handler: MessageHandler;
}

/**
 * Wrapper simples do kafkajs.
 *
 * - Produtores chamam `publish(topic, payload)`.
 * - Consumidores se registram com `subscribe(topic, groupId, handler)` no `onModuleInit`;
 *   a conexão de fato acontece no `onApplicationBootstrap`, depois que todos se registraram.
 *
 * Se `KAFKA_BROKERS` não estiver definido ou o broker estiver fora do ar, a API continua
 * funcionando: `publish` devolve `false` e quem chamou decide o que fazer (fallback).
 */
@Injectable()
export class KafkaService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private readonly kafka?: Kafka;
  private producer?: Producer;
  private readonly consumers: Consumer[] = [];
  private readonly subscriptions: Subscription[] = [];
  private connected = false;

  constructor() {
    const brokers = (process.env.KAFKA_BROKERS ?? '')
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);

    if (brokers.length === 0) {
      this.logger.warn('KAFKA_BROKERS não definido: mensageria desativada (notificações serão gravadas direto no banco).');
      return;
    }

    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID ?? 'cinema-backend',
      brokers,
      logLevel: logLevel.WARN,
      retry: { retries: 3 },
    });
  }

  get isConnected() {
    return this.connected;
  }

  subscribe(topic: string, groupId: string, handler: MessageHandler) {
    this.subscriptions.push({ topic, groupId, handler });
  }

  async publish(topic: string, payload: unknown, key?: string): Promise<boolean> {
    if (!this.connected || !this.producer) return false;
    try {
      await this.producer.send({
        topic,
        messages: [{ key, value: JSON.stringify(payload) }],
      });
      return true;
    } catch (err) {
      this.logger.error(`Falha ao publicar em "${topic}": ${(err as Error).message}`);
      return false;
    }
  }

  onApplicationBootstrap() {
    if (!this.kafka) return;
    // não bloqueia a subida da API enquanto o broker responde
    void this.connect();
  }

  private async connect() {
    const kafka = this.kafka!;
    try {
      const topics = [...new Set(this.subscriptions.map((s) => s.topic))];
      if (topics.length > 0) {
        const admin = kafka.admin();
        await admin.connect();
        await admin.createTopics({ topics: topics.map((topic) => ({ topic })) });
        await admin.disconnect();
      }

      this.producer = kafka.producer();
      await this.producer.connect();

      for (const { topic, groupId, handler } of this.subscriptions) {
        const consumer = kafka.consumer({ groupId });
        await consumer.connect();
        await consumer.subscribe({ topic, fromBeginning: true });
        await consumer.run({
          eachMessage: async ({ message }) => {
            if (!message.value) return;
            try {
              await handler(JSON.parse(message.value.toString()));
            } catch (err) {
              this.logger.error(`Erro ao processar mensagem de "${topic}": ${(err as Error).message}`);
            }
          },
        });
        this.consumers.push(consumer);
      }

      this.connected = true;
      this.logger.log(`Kafka conectado. Consumindo: ${topics.join(', ') || '(nenhum tópico)'}`);
    } catch (err) {
      this.logger.error(
        `Não foi possível conectar ao Kafka (${(err as Error).message}). ` +
          'A API segue funcionando e as notificações serão gravadas direto no banco.',
      );
    }
  }

  async onModuleDestroy() {
    await Promise.allSettled([...this.consumers.map((c) => c.disconnect()), this.producer?.disconnect()]);
  }
}
