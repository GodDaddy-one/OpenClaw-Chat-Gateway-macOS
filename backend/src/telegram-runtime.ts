import axios from 'axios';
import type DB from './db';
import type SessionManager from './session-manager';
import type OpenClawClient from './openclaw-client';

function escapeHtml(text: string) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

type Deps = {
  db: DB;
  sessionManager: SessionManager;
  getConnection: (sessionId: string) => Promise<OpenClawClient>;
};

export class TelegramRuntime {
  private deps: Deps;
  private timers = new Map<string, NodeJS.Timeout>();
  private offsets = new Map<string, number>();
  private processing = new Set<string>();

  constructor(deps: Deps) {
    this.deps = deps;
  }

  syncAll() {
    const sessions = this.deps.sessionManager.getAllSessions();
    const enabledAgentIds = new Set<string>();

    for (const session of sessions) {
      const raw = this.deps.db.getConfig(`telegram:${session.agentId}`);
      if (!raw) continue;
      let cfg: any = {};
      try { cfg = JSON.parse(raw); } catch {}
      if (!cfg?.enabled || !cfg?.botToken) continue;
      enabledAgentIds.add(session.agentId);
      if (!this.timers.has(session.agentId)) {
        this.startAgent(session.agentId, session.id, cfg.botToken, cfg.allowFrom || '');
      }
    }

    for (const [agentId] of this.timers) {
      if (!enabledAgentIds.has(agentId)) {
        this.stopAgent(agentId);
      }
    }
  }

  stopAll() {
    for (const [agentId] of this.timers) this.stopAgent(agentId);
  }

  private startAgent(agentId: string, sessionId: string, token: string, allowFrom: string) {
    const tick = async () => {
      if (this.processing.has(agentId)) return;
      this.processing.add(agentId);
      try {
        const offset = this.offsets.get(agentId) || 0;
        const resp = await axios.get(`https://api.telegram.org/bot${token}/getUpdates`, {
          params: { timeout: 0, offset, allowed_updates: JSON.stringify(['message']) },
          timeout: 15000,
          validateStatus: () => true,
        });
        const data = resp.data || {};
        if (!data.ok || !Array.isArray(data.result)) return;

        for (const upd of data.result) {
          const nextOffset = Number(upd.update_id || 0) + 1;
          this.offsets.set(agentId, nextOffset);
          const msg = upd.message;
          const chatId = msg?.chat?.id;
          const text = String(msg?.text || '').trim();
          const fromId = String(msg?.from?.id || '');
          if (!chatId || !text) continue;
          if (allowFrom && String(allowFrom).trim() && String(allowFrom).trim() !== fromId) continue;

          try {
            const client = await this.deps.getConnection(sessionId);
            const reply = await client.sendChatMessage({ sessionKey: sessionId, message: text, agentId });
            const finalText = String(reply || '').trim() || '收到，但这次没有正文输出。';
            await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
              chat_id: chatId,
              text: finalText,
              parse_mode: 'HTML'
            }, { timeout: 15000, validateStatus: () => true });
          } catch (err: any) {
            const errMsg = escapeHtml(err?.message || '处理失败');
            await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
              chat_id: chatId,
              text: `❌ ${errMsg}`,
              parse_mode: 'HTML'
            }, { timeout: 15000, validateStatus: () => true }).catch(() => {});
          }
        }
      } catch {
        // swallow; next tick retries
      } finally {
        this.processing.delete(agentId);
      }
    };

    void tick();
    const timer = setInterval(tick, 3000);
    this.timers.set(agentId, timer);
    console.log(`[TelegramRuntime] started agent=${agentId} session=${sessionId}`);
  }

  private stopAgent(agentId: string) {
    const timer = this.timers.get(agentId);
    if (timer) clearInterval(timer);
    this.timers.delete(agentId);
    this.offsets.delete(agentId);
    this.processing.delete(agentId);
    console.log(`[TelegramRuntime] stopped agent=${agentId}`);
  }
}
