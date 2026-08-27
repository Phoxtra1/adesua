export type VideoProvider = "youtube" | "vimeo" | "direct" | "unsupported" | "invalid";

export interface VideoSourceInfo {
  rawUrl: string;
  provider: VideoProvider;
  providerName: string;
  videoId?: string;
  embedUrl?: string;
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Universal Video URL Parser & Provider Auto-Detector
 * Extensible design allowing future providers (e.g. DailyMotion, Loom) to be registered seamlessly.
 */
export function parseVideoUrl(rawUrl: string): VideoSourceInfo {
  const url = (rawUrl || "").trim();
  if (!url) {
    return {
      rawUrl: "",
      provider: "invalid",
      providerName: "Unknown",
      isValid: false,
      errorMessage: "Please enter a valid video URL.",
    };
  }

  // Validate URL structure & protocol safety
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return {
        rawUrl: url,
        provider: "invalid",
        providerName: "Invalid Protocol",
        isValid: false,
        errorMessage: "Only secure http:// or https:// video URLs are allowed.",
      };
    }
  } catch {
    return {
      rawUrl: url,
      provider: "invalid",
      providerName: "Invalid Format",
      isValid: false,
      errorMessage: "The URL format is invalid. Please paste a full web link.",
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // 1. YouTube Detection
  if (
    hostname.includes("youtube.com") ||
    hostname.includes("youtu.be") ||
    hostname.includes("youtube-nocookie.com")
  ) {
    let videoId: string | null = null;

    if (hostname.includes("youtu.be")) {
      // e.g. https://youtu.be/dQw4w9WgXcQ
      videoId = parsedUrl.pathname.substring(1).split("/")[0].split("?")[0];
    } else if (parsedUrl.pathname.startsWith("/embed/")) {
      // e.g. https://www.youtube.com/embed/dQw4w9WgXcQ
      videoId = parsedUrl.pathname.replace("/embed/", "").split("/")[0].split("?")[0];
    } else if (parsedUrl.pathname.startsWith("/shorts/")) {
      // e.g. https://www.youtube.com/shorts/dQw4w9WgXcQ
      videoId = parsedUrl.pathname.replace("/shorts/", "").split("/")[0].split("?")[0];
    } else if (parsedUrl.pathname.startsWith("/v/")) {
      // e.g. https://www.youtube.com/v/dQw4w9WgXcQ
      videoId = parsedUrl.pathname.replace("/v/", "").split("/")[0].split("?")[0];
    } else {
      // e.g. https://www.youtube.com/watch?v=dQw4w9WgXcQ
      videoId = parsedUrl.searchParams.get("v");
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        rawUrl: url,
        provider: "youtube",
        providerName: "YouTube",
        videoId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`,
        isValid: true,
      };
    } else {
      return {
        rawUrl: url,
        provider: "youtube",
        providerName: "YouTube",
        isValid: false,
        errorMessage: "Could not extract a valid YouTube video ID from the provided link.",
      };
    }
  }

  // 2. Vimeo Detection
  if (hostname.includes("vimeo.com")) {
    // e.g. https://vimeo.com/76979871 or https://player.vimeo.com/video/76979871
    const vimeoMatch = parsedUrl.pathname.match(/(?:videos\/|video\/|channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/\d+\/video\/|)(\d+)/);
    const videoId = vimeoMatch ? vimeoMatch[1] : null;

    if (videoId) {
      return {
        rawUrl: url,
        provider: "vimeo",
        providerName: "Vimeo",
        videoId,
        embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1&dnt=1`,
        isValid: true,
      };
    } else {
      return {
        rawUrl: url,
        provider: "vimeo",
        providerName: "Vimeo",
        isValid: false,
        errorMessage: "Could not extract a valid Vimeo video ID from the link.",
      };
    }
  }

  // 3. Direct Video File Detection (.mp4, .webm, .ogg, .mov, etc.)
  const pathname = parsedUrl.pathname.toLowerCase();
  const isDirectVideoExt = /\.(mp4|webm|ogg|m4v|mov)$/i.test(pathname);

  if (isDirectVideoExt) {
    return {
      rawUrl: url,
      provider: "direct",
      providerName: "Direct Video (HTML5)",
      embedUrl: url,
      isValid: true,
    };
  }

  // Check if query params or content-type hints direct stream
  if (url.includes(".mp4?") || url.includes(".webm?") || url.includes(".mov?")) {
    return {
      rawUrl: url,
      provider: "direct",
      providerName: "Direct Video (HTML5)",
      embedUrl: url,
      isValid: true,
    };
  }

  // 4. Unsupported Providers
  return {
    rawUrl: url,
    provider: "unsupported",
    providerName: "Unsupported Source",
    isValid: false,
    errorMessage:
      "This video provider is not currently supported. Supported providers are YouTube, Vimeo, and direct video files (.mp4, .webm).",
  };
}
