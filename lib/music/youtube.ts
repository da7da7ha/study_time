export type YouTubePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  nextVideo(): void;
  previousVideo(): void;
  loadVideoById(id: string): void;
  setVolume(volume: number): void;
  destroy(): void;
};

/** What a new player starts with. */
export type Media = { kind: "playlist" | "video"; id: string };

type PlayerOptions = {
  width: number;
  height: number;
  host: string;
  videoId?: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onStateChange: (event: { data: number }) => void;
    onError: () => void;
    onAutoplayBlocked: () => void;
  };
};

type YouTubeApi = { Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer };

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const PlayerState = { ended: 0, playing: 1, paused: 2, buffering: 3 } as const;

/** YouTube's API policies require at least 200 x 200 px. */
export const PLAYER_SIZE = 200;

const LOAD_TIMEOUT_MS = 15_000;
let loading: Promise<YouTubeApi> | null = null;

function loadApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT as YouTubeApi);
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      loading = null;
      reject(new Error("The YouTube player could not be loaded"));
    };
    const timeout = window.setTimeout(fail, LOAD_TIMEOUT_MS);
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      resolve(window.YT as YouTubeApi);
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

/** Loads YouTube's script on first use, then puts a player inside `container`. */
export async function createPlayer(
  container: HTMLElement,
  media: Media,
  events: PlayerOptions["events"],
  isCancelled: () => boolean,
): Promise<YouTubePlayer | null> {
  const api = await loadApi();
  if (isCancelled()) return null;
  // YouTube replaces this element with its iframe, so React must not own it.
  const target = document.createElement("div");
  container.replaceChildren(target);
  return new api.Player(target, {
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    host: "https://www.youtube-nocookie.com",
    ...(media.kind === "video" ? { videoId: media.id } : {}),
    playerVars: {
      ...(media.kind === "playlist" ? { listType: "playlist", list: media.id, loop: 1 } : {}),
      playsinline: 1,
      rel: 0,
      origin: window.location.origin,
    },
    events,
  });
}
