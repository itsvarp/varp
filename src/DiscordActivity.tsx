import { useEffect, useRef, useState } from "react";
import { connectTaggleSocket } from "./lib/taggleSocket";

const CONFIGURED_API_URL = import.meta.env.VITE_ACTIVITY_API_URL as
  | string
  | undefined;
const API_URL = CONFIGURED_API_URL ?? "http://localhost:4000";
const DISCORD_USER_ID =
  (import.meta.env.VITE_DISCORD_USER_ID as string | undefined) ??
  "490201225921298463";
const LANYARD_URL = `https://api.lanyard.rest/v1/users/${encodeURIComponent(DISCORD_USER_ID)}`;

function shouldUseLocalApi(): boolean {
  if (CONFIGURED_API_URL) return true;
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

type DiscordUser = {
  id: string;
  username?: string | null;
  global_name?: string | null;
  avatar?: string | null;
};

type DiscordActivity = {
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

type Spotify = {
  track_id?: string | null;
  song?: string | null;
  artist?: string | null;
  album?: string | null;
  album_art_url?: string | null;
  timestamps?: { start?: number | null; end?: number | null } | null;
};

type Presence = {
  discord_user?: DiscordUser;
  discord_status?: string;
  activities?: DiscordActivity[];
  listening_to_spotify?: boolean;
  spotify?: Spotify | null;
  active_on_discord_desktop?: boolean;
  active_on_discord_mobile?: boolean;
  active_on_discord_web?: boolean;
};

type View = {
  verb: string;
  primary: string;
  secondary: string;
  time: string;
  url: string | null;
  imageUrl: string;
  fallbackAvatarUrl: string;
  status: string;
};

const VERBS: Record<number, string> = {
  0: "playing",
  1: "streaming",
  2: "listening to",
  3: "watching",
  5: "competing in",
};

function elapsed(start: number | null | undefined, now: number): string {
  if (typeof start !== "number" || !Number.isFinite(start)) return "";

  const seconds = Math.max(0, Math.round((now - start) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `for ${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `for ${hours}h ${minutes % 60}m`;

  const days = Math.floor(hours / 24);
  return `for ${days}d ${hours % 24}h`;
}

function defaultAvatarIndex(id: string): number {
  try {
    return Number((BigInt(id) >> 22n) % 6n);
  } catch {
    return 0;
  }
}

function avatarUrl(user: DiscordUser | undefined): string | null {
  if (!user?.id) return null;

  if (user.avatar) {
    const ext = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
  }

  return `https://cdn.discordapp.com/embed/avatars/${defaultAvatarIndex(user.id)}.png`;
}

function activityImageUrl(activity: DiscordActivity): string | null {
  const image = activity.assets?.large_image;
  if (!image) return null;

  if (image.startsWith("spotify:")) {
    return `https://i.scdn.co/image/${image.slice("spotify:".length)}`;
  }

  if (image.startsWith("https://") || image.startsWith("http://")) {
    return image;
  }

  // Proxied external assets (mp:external/...) cannot be rebuilt without the
  // original URL, so fall back to the user's avatar instead.
  if (image.startsWith("mp:")) return null;

  if (activity.application_id) {
    return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${image}.png`;
  }

  return null;
}

function activePlatforms(presence: Presence): string {
  const platforms = [
    presence.active_on_discord_desktop ? "desktop" : null,
    presence.active_on_discord_mobile ? "mobile" : null,
    presence.active_on_discord_web ? "web" : null,
  ].filter(Boolean);

  return platforms.length > 0 ? `active on ${platforms.join(", ")}` : "";
}

function buildView(presence: Presence, now: number): View | null {
  const user = presence.discord_user;
  const status = presence.discord_status ?? "offline";
  if (!user?.id || status === "offline") return null;

  const avatar = avatarUrl(user);
  if (!avatar) return null;

  const username = user.username ? `@${user.username}` : "";
  const displayName = user.global_name || user.username || "Discord";

  if (presence.listening_to_spotify && presence.spotify) {
    const song = presence.spotify.song ?? "Spotify";
    const artist = presence.spotify.artist ?? "";
    const trackId = presence.spotify.track_id;

    return {
      verb: "listening to",
      primary: song,
      secondary: artist || "Spotify",
      time: elapsed(presence.spotify.timestamps?.start, now),
      url: trackId ? `https://open.spotify.com/track/${trackId}` : null,
      imageUrl: presence.spotify.album_art_url || avatar,
      fallbackAvatarUrl: avatar,
      status,
    };
  }

  const activity = (presence.activities ?? []).find(
    (item) => item.type !== 4 && Boolean(item.name),
  );

  if (activity) {
    const details = [activity.details, activity.state].filter(Boolean).join(" · ");

    return {
      verb: VERBS[activity.type ?? 0] ?? "playing",
      primary: activity.name ?? "Discord activity",
      secondary: details,
      time: elapsed(activity.timestamps?.start, now),
      url: activity.url ?? null,
      imageUrl: activityImageUrl(activity) ?? avatar,
      fallbackAvatarUrl: avatar,
      status,
    };
  }

  const platforms = activePlatforms(presence);

  return {
    verb: "on discord",
    primary: displayName,
    secondary: [username, platforms].filter(Boolean).join(" · "),
    time: "",
    url: null,
    imageUrl: avatar,
    fallbackAvatarUrl: avatar,
    status,
  };
}

function mergePresence(primary: Presence, fallback: Presence): Presence {
  const pUser = primary.discord_user;
  const fUser = fallback.discord_user;

  return {
    ...fallback,
    ...primary,
    discord_user: {
      id: pUser?.id ?? fUser?.id ?? DISCORD_USER_ID,
      username: pUser?.username ?? fUser?.username ?? null,
      global_name: pUser?.global_name ?? fUser?.global_name ?? null,
      avatar: pUser?.avatar ?? fUser?.avatar ?? null,
    },
  };
}

export default function DiscordActivity() {
  const [presence, setPresence] = useState<Presence | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lanyardProfileRef = useRef<Presence | null>(null);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const useLocal = shouldUseLocalApi();

    async function fetchJson(url: string): Promise<Presence | null> {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
          headers: { accept: "application/json" },
        });
        if (!response.ok) return null;
        const payload = (await response.json()) as { data?: Presence };
        return payload.data ?? null;
      } catch {
        return null;
      }
    }

    async function applyPresence(next: Presence) {
      if (!next.discord_user?.avatar || !next.discord_user?.username) {
        if (!lanyardProfileRef.current) {
          lanyardProfileRef.current = await fetchJson(LANYARD_URL);
        }
        if (lanyardProfileRef.current) {
          setPresence(mergePresence(next, lanyardProfileRef.current));
          setNow(Date.now());
          return;
        }
      }
      setPresence(next);
      setNow(Date.now());
    }

    async function loadInitial() {
      const localData = useLocal
        ? await fetchJson(
            `${API_URL}/v1/discord/users/${encodeURIComponent(DISCORD_USER_ID)}`,
          )
        : null;

      const needsLanyard =
        !localData ||
        !localData.discord_user?.avatar ||
        !localData.discord_user?.username;

      if (!needsLanyard && localData) {
        setPresence(localData);
        return;
      }

      const lanyardData = await fetchJson(LANYARD_URL);
      if (lanyardData) lanyardProfileRef.current = lanyardData;

      if (localData && lanyardData) {
        setPresence(mergePresence(localData, lanyardData));
      } else if (localData ?? lanyardData) {
        setPresence(localData ?? lanyardData);
      }
    }

    void loadInitial();

    const disconnect = connectTaggleSocket<Presence>({
      apiUrl: useLocal ? API_URL : "https://api.lanyard.rest",
      subscribeToId: DISCORD_USER_ID,
      eventType: "PRESENCE_UPDATE",
      onData: (next) => {
        void applyPresence(next);
      },
    });

    return () => {
      controller.abort();
      disconnect();
    };
  }, []);

  const view = presence ? buildView(presence, now) : null;
  if (!view) return null;

  const defaultEmbedAvatar = `https://cdn.discordapp.com/embed/avatars/${defaultAvatarIndex(DISCORD_USER_ID)}.png`;

  const content = (
    <>
      <span className="activity-avatar-wrap">
        <img
          className="activity-avatar"
          src={view.imageUrl}
          alt=""
          width={64}
          height={64}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== view.fallbackAvatarUrl) {
              img.src = view.fallbackAvatarUrl;
            } else if (img.src !== defaultEmbedAvatar) {
              img.src = defaultEmbedAvatar;
            }
          }}
        />
        <span
          className={`activity-status activity-status-${view.status}`}
          aria-hidden="true"
        />
      </span>

      <span className="activity-body">
        <span className="activity-head">
          <span className="activity-verb">{view.verb}</span>
          {view.time ? (
            <span className="activity-time">{view.time}</span>
          ) : null}
        </span>
        <span className="activity-repo">{view.primary}</span>
        {view.secondary ? (
          <span className="activity-title">{view.secondary}</span>
        ) : null}
      </span>
    </>
  );

  if (!view.url) {
    return (
      <aside className="activity" aria-label="Discord activity">
        {content}
      </aside>
    );
  }

  return (
    <a
      className="activity"
      href={view.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Discord activity: ${view.primary}`}
    >
      {content}
    </a>
  );
}
