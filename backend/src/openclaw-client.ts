import { EventEmitter } from 'events';
import { spawn } from 'child_process';
import crypto from 'crypto';

export interface OpenClawConfig {
  gatewayUrl: string;
  token?: string;
  password?: string;
}

type AgentJsonResult = {
  payloads?: Array<{ text?: string | null; mediaUrl?: string | null }>;
  result?: {
    payloads?: Array<{ text?: string | null; mediaUrl?: string | null }>;
    meta?: Record<string, unknown>;
  };
  meta?: Record<string, unknown>;
};

export class OpenClawClient extends EventEmitter {
  private config: OpenClawConfig;
  private connected = false;

  constructor(config: OpenClawConfig) {
    super();
    this.config = config;
  }

  private async runCommand(args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
    return await new Promise((resolve, reject) => {
      const child = spawn('openclaw', args, {
        env: { ...process.env },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      child.on('error', reject);
      child.on('close', (code) => {
        resolve({ stdout, stderr, code: code ?? 0 });
      });
    });
  }

  private extractJsonObject(text: string): any {
    const lines = text.trim().split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const slice = lines.slice(i).join('\n').trim();
      if (!slice.startsWith('{')) continue;
      try {
        return JSON.parse(slice);
      } catch {
        continue;
      }
    }
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const candidate = text.slice(start, end + 1);
      return JSON.parse(candidate);
    }
    throw new Error('No JSON result found in OpenClaw output');
  }

  private parseAgentText(stdout: string): string {
    const parsed = this.extractJsonObject(stdout) as AgentJsonResult;
    const payloads = parsed.result?.payloads ?? parsed.payloads ?? [];
    const parts = payloads
      .map((entry) => (entry?.text ?? '').trim())
      .filter(Boolean);
    return parts.join('\n\n').trim();
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    const result = await this.runCommand(['status']);
    if (result.code !== 0) {
      throw new Error(result.stderr.trim() || result.stdout.trim() || 'OpenClaw status check failed');
    }
    this.connected = true;
    this.emit('connected');
  }

  async sendChatMessageStreaming(params: { sessionKey: string; message: string; agentId?: string }): Promise<{ runId: string }> {
    await this.connect();
    const runId = crypto.randomUUID();

    const args = ['agent', '--session-id', params.sessionKey, '--message', params.message, '--json'];
    if (params.agentId && params.agentId !== 'main') {
      args.splice(1, 0, '--agent', params.agentId);
    }

    const child = spawn('openclaw', args, {
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      this.emit('chat.error', {
        sessionKey: params.sessionKey,
        runId,
        error: String(error),
      });
    });

    child.on('close', () => {
      try {
        const text = this.parseAgentText(stdout);
        this.emit('chat.final', {
          sessionKey: params.sessionKey,
          runId,
          text,
        });
      } catch (error: any) {
        const detail = stderr.trim() || stdout.trim() || String(error?.message || error);
        this.emit('chat.error', {
          sessionKey: params.sessionKey,
          runId,
          error: detail,
        });
      }
    });

    return { runId };
  }

  async sendChatMessage(params: { sessionKey: string; message: string; agentId?: string }): Promise<string> {
    await this.connect();
    const args = ['agent', '--session-id', params.sessionKey, '--message', params.message, '--json'];
    if (params.agentId && params.agentId !== 'main') {
      args.splice(1, 0, '--agent', params.agentId);
    }
    const result = await this.runCommand(args);
    if (result.code !== 0 && !result.stdout.includes('{')) {
      throw new Error(result.stderr.trim() || result.stdout.trim() || 'OpenClaw agent command failed');
    }
    return this.parseAgentText(result.stdout);
  }

  async testConnection(): Promise<boolean> {
    try {
      const result = await this.runCommand(['dashboard', '--no-open']);
      return result.code === 0 && /Dashboard URL:/i.test(result.stdout + result.stderr);
    } catch {
      return false;
    }
  }

  disconnect(): void {
    this.connected = false;
    this.emit('disconnected');
  }
}

export default OpenClawClient;
