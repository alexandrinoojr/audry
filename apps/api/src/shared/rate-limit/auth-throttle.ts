import { DurableObject } from 'cloudflare:workers';
import { systemClock } from '../clock';
import type { RateLimitDecision } from './rate-limit-store';
import { decideSlidingWindow } from './sliding-window';

type HitRow = { ts: number };

/**
 * Durable Object com SQLite que conta os pedidos de UMA chave do limitador (um objeto por chave,
 * `idFromName(key)`). Um DO processa uma chamada por vez, então ler, decidir e gravar não sofre
 * corrida entre isolates (skill seguranca §4.5.5). O binding Rate Limiting não serve aqui: só
 * aceita janelas de 10 s ou 60 s (Pattern 6 da RESEARCH).
 * Exemplo (via stub): await env.AUTH_THROTTLE.get(env.AUTH_THROTTLE.idFromName(key)).hit(5, 3600)
 */
export class AuthThrottle extends DurableObject<Cloudflare.Env> {
  /** RPC: registra o pedido se houver vaga na janela e devolve a decisão. */
  async hit(limit: number, windowSeconds: number): Promise<RateLimitDecision> {
    const nowMs = systemClock.nowMs();
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS hits (ts INTEGER NOT NULL)');
    const timestamps = sql
      .exec<HitRow>('SELECT ts FROM hits')
      .toArray()
      .map((row) => row.ts);
    const { decision } = decideSlidingWindow(timestamps, nowMs, limit, windowSeconds);
    sql.exec('DELETE FROM hits WHERE ts <= ?', nowMs - windowSeconds * 1000);
    if (decision.allowed) sql.exec('INSERT INTO hits (ts) VALUES (?)', nowMs);
    // Quando a janela inteira passar, o alarme apaga o objeto (a chave traz o HMAC do e-mail: LGPD).
    await this.ctx.storage.setAlarm(nowMs + windowSeconds * 1000);
    return { allowed: decision.allowed, retryAfterSeconds: decision.retryAfterSeconds };
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
