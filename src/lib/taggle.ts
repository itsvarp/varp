import { useEffect, useState } from "react";

export const TAGGLE_API_URL = (
  (import.meta.env.VITE_ACTIVITY_API_URL as string | undefined)?.trim() ||
  (import.meta.env.DEV ? "http://localhost:4000" : "")
).replace(/\/+$/, "");

export const TAGGLE_DISCORD_USER_ID =
  (import.meta.env.VITE_DISCORD_USER_ID as string | undefined) ??
  "490201225921298463";

export const TAGGLE_GITHUB_USERNAME =
  (import.meta.env.VITE_ACTIVITY_USERNAME as string | undefined) ?? "itsvarp";

export type DiscordUser = {
  id: string;
  username?: string | null;
  global_name?: string | null;
  avatar?: string | null;
};

export type DiscordActivity = {
  name?: string;
  type?: number;
  application_id?: string | null;
  details?: string | null;
  state?: string | null;
  url?: string | null;
  sync_id?: string | null;
  timestamps?: { start?: number | null; end?: number | null } | null;
  assets?: {
    large_image?: string | null;
    large_text?: string | null;
    small_image?: string | null;
  } | null;
};

export type DiscordCoding = {
  editor?: string | null;
  details?: string | null;
  state?: string | null;
  timestamps?: { start?: number | null; end?: number | null } | null;
};

export type DiscordSpotify = {
  track_id?: string | null;
  song?: string | null;
  artist?: string | null;
  album?: string | null;
  album_art_url?: string | null;
  timestamps?: { start?: number | null; end?: number | null } | null;
};

export type DiscordPresence = {
  discord_user?: DiscordUser;
  discord_status?: string;
  activities?: DiscordActivity[];
  listening_to_spotify?: boolean;
  spotify?: DiscordSpotify | null;
  coding?: DiscordCoding | null;
  active_on_discord_desktop?: boolean;
  active_on_discord_mobile?: boolean;
  active_on_discord_web?: boolean;
  kv?: Record<string, unknown>;
};

export type GitHubCommit = {
  sha: string;
  message: string | null;
  repo: string | null;
  private: boolean;
  url: string | null;
  timestamp: string;
};

export type GitHubPullRequest = {
  id: number;
  title: string | null;
  repo: string | null;
  state: string;
  private: boolean;
  url: string | null;
  updated_at: string;
};

export type GitHubIssue = {
  number: number;
  title: string | null;
  repo: string | null;
  state: string;
  private: boolean;
  url: string | null;
  updated_at: string;
};

export type GitHubSnapshot = {
  user?: { avatar_url?: string | null };
  commits?: GitHubCommit[];
  pull_requests?: GitHubPullRequest[];
  issues?: GitHubIssue[];
  kv?: Record<string, unknown>;
};

export type TaggleProfileState = {
  discord: DiscordPresence | null;
  github: GitHubSnapshot | null;
};

type Listener = (state: TaggleProfileState) => void;

function toWebSocketUrl(apiUrl: string): string {
  const base = apiUrl.replace(/\/+$/, "");
  if (base.startsWith("https://")) {
    return `wss://${base.slice("https://".length)}/socket`;
  }
  if (base.startsWith("http://")) {
    return `ws://${base.slice("http://".length)}/socket`;
  }
  return `${base}/socket`;
}

function mergePresence(
  prev: DiscordPresence | null,
  next: DiscordPresence | null,
): DiscordPresence | null {
  if (!next) return prev;
  if (!prev?.discord_user || !next.discord_user) return next;

  const pUser = prev.discord_user;
  const nUser = next.discord_user;
  if (pUser.id && nUser.id && pUser.id !== nUser.id) return next;

  // Keep known user profile fields (notably avatar/username) if a transient
  // presence frame only included user.id.
  return {
    ...next,
    discord_user: {
      ...nUser,
      username: nUser.username ?? pUser.username ?? null,
      global_name: nUser.global_name ?? pUser.global_name ?? null,
      avatar: nUser.avatar ?? pUser.avatar ?? null,
    },
  };
}

class SharedProfileClient {
  private state: TaggleProfileState = { discord: null, github: null };
  private listeners = new Set<Listener>();
  private ws: WebSocket | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private abortController: AbortController | null = null;
  private backoffMs = 1_000;
  private active = false;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);

    if (!this.active) {
      this.start();
    }

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private setDiscord(next: DiscordPresence | null) {
    const merged = mergePresence(this.state.discord, next);
    if (merged !== this.state.discord) {
      this.state = { ...this.state, discord: merged };
      this.emit();
    }
  }

  private setGitHub(next: GitHubSnapshot | null) {
    if (next && next !== this.state.github) {
      this.state = { ...this.state, github: next };
      this.emit();
    }
  }

  private start() {
    this.active = true;
    if (!TAGGLE_API_URL) return;
    void this.fetchInitial();
    this.connectSocket();
  }

  private stop() {
    this.active = false;
    this.abortController?.abort();
    this.abortController = null;
    this.clearTimers();
    this.ws?.close();
    this.ws = null;
  }

  private clearTimers() {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private async fetchInitial() {
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;

    const primary = TAGGLE_DISCORD_USER_ID || TAGGLE_GITHUB_USERNAME;
    if (!primary) return;

    let gotDiscord = false;
    let gotGithub = false;

    try {
      const res = await fetch(
        `${TAGGLE_API_URL}/v1/profiles/${encodeURIComponent(primary)}?limit=5`,
        {
          signal: controller.signal,
          cache: "no-store",
          headers: { accept: "application/json" },
        },
      );
      if (res.ok) {
        const body = (await res.json()) as {
          success?: boolean;
          data?: { discord?: DiscordPresence | null; github?: GitHubSnapshot | null };
        };
        if (body.data?.discord) {
          this.setDiscord(body.data.discord);
          gotDiscord = true;
        }
        if (body.data?.github) {
          this.setGitHub(body.data.github);
          gotGithub = true;
        }
      }
    } catch {
      // Fall through to individual endpoints or keep WebSocket INIT_STATE.
    }

    if (controller.signal.aborted) return;

    const fallbacks: Promise<void>[] = [];
    if (!gotDiscord && TAGGLE_DISCORD_USER_ID) {
      fallbacks.push(
        fetch(
          `${TAGGLE_API_URL}/v1/discord/users/${encodeURIComponent(TAGGLE_DISCORD_USER_ID)}`,
          {
            signal: controller.signal,
            cache: "no-store",
            headers: { accept: "application/json" },
          },
        )
          .then(async (r) => {
            if (!r.ok) return;
            const json = (await r.json()) as { data?: DiscordPresence };
            if (json.data) this.setDiscord(json.data);
          })
          .catch(() => {}),
      );
    }

    if (!gotGithub && TAGGLE_GITHUB_USERNAME) {
      fallbacks.push(
        fetch(
          `${TAGGLE_API_URL}/v1/github/users/${encodeURIComponent(TAGGLE_GITHUB_USERNAME)}?limit=5`,
          {
            signal: controller.signal,
            cache: "no-store",
            headers: { accept: "application/json" },
          },
        )
          .then(async (r) => {
            if (!r.ok) return;
            const json = (await r.json()) as { data?: GitHubSnapshot };
            if (json.data) this.setGitHub(json.data);
          })
          .catch(() => {}),
      );
    }

    await Promise.all(fallbacks);
  }

  private scheduleReconnect() {
    if (!this.active) return;
    const delay = this.backoffMs;
    this.backoffMs = Math.min(this.backoffMs * 2, 30_000);
    this.reconnectTimer = window.setTimeout(() => this.connectSocket(), delay);
  }

  private connectSocket() {
    if (!this.active) return;

    const ids = [TAGGLE_DISCORD_USER_ID, TAGGLE_GITHUB_USERNAME].filter(Boolean);
    if (ids.length === 0) return;

    let ws: WebSocket;
    try {
      ws = new WebSocket(toWebSocketUrl(TAGGLE_API_URL));
      this.ws = ws;
    } catch {
      this.scheduleReconnect();
      return;
    }

    ws.onmessage = (event) => {
      if (!this.active || typeof event.data !== "string") return;

      let msg: { op?: number; t?: string; d?: unknown };
      try {
        msg = JSON.parse(event.data) as { op?: number; t?: string; d?: unknown };
      } catch {
        return;
      }

      if (msg.op === 1) {
        this.backoffMs = 1_000;
        const rawInterval = (msg.d as { heartbeat_interval?: unknown } | undefined)
          ?.heartbeat_interval;
        const interval =
          typeof rawInterval === "number" ? Math.max(5_000, rawInterval) : 30_000;

        ws.send(
          JSON.stringify({
            op: 2,
            d: {
              subscribe_to_ids: ids,
              filter: { limit: 5 },
            },
          }),
        );

        if (this.heartbeatTimer !== null) {
          window.clearInterval(this.heartbeatTimer);
        }
        this.heartbeatTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: 3 }));
          }
        }, interval);
        return;
      }

      if (msg.op !== 0 || msg.d == null || typeof msg.d !== "object") return;

      if (msg.t === "INIT_STATE") {
        const map = msg.d as Record<string, unknown>;
        if ("discord_user" in map) {
          this.setDiscord(map as DiscordPresence);
          return;
        }
        if ("commits" in map || "user" in map) {
          this.setGitHub(map as GitHubSnapshot);
          return;
        }
        const dc = map[TAGGLE_DISCORD_USER_ID];
        if (dc && typeof dc === "object") {
          this.setDiscord(dc as DiscordPresence);
        }
        const gh = map[TAGGLE_GITHUB_USERNAME];
        if (gh && typeof gh === "object") {
          this.setGitHub(gh as GitHubSnapshot);
        }
        return;
      }

      if (msg.t === "PRESENCE_UPDATE") {
        this.setDiscord(msg.d as DiscordPresence);
        return;
      }

      if (msg.t === "ACTIVITY_UPDATE") {
        this.setGitHub(msg.d as GitHubSnapshot);
      }
    };

    ws.onclose = () => {
      this.clearTimers();
      this.scheduleReconnect();
    };

    ws.onerror = () => {
      ws.close();
    };
  }
}

const sharedClient = new SharedProfileClient();

/**
 * Subscribes a React component to the shared Taggle `/v1/profiles` +
 * multiplexed WebSocket stream.
 */
export function useTaggleProfile(): TaggleProfileState {
  const [profile, setProfile] = useState<TaggleProfileState>({
    discord: null,
    github: null,
  });

  useEffect(() => sharedClient.subscribe(setProfile), []);

  return profile;
}
