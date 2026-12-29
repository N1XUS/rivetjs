/** What a file is for people: a picture, a film, a sound, something to read, or not known. */
export type ChatAttachmentMediaType = "audio" | "document" | "image" | "unknown" | "video";

/** What a file is in detail, which picks its icon. */
export type ChatAttachmentFileKind =
  "pdf" | "archive" | "spreadsheet" | "document" | "code" | "audio" | "video" | "image" | "generic";

/** Patterns with the kind each one stands for. The first that fits counts. */
type KindPatterns = readonly (readonly [ChatAttachmentFileKind, RegExp])[];

const MIME_TYPES: KindPatterns = [
  ["pdf", /^application\/pdf$/],
  ["image", /^image\//],
  ["video", /^video\//],
  ["audio", /^audio\//],
  ["archive", /zip|compressed|x-tar|gzip|x-7z|x-rar/],
  ["spreadsheet", /spreadsheet|ms-excel|text\/csv|tab-separated/],
  ["code", /json|javascript|typescript|x-python|x-sh|text\/html|text\/css|xml|yaml/],
  ["document", /msword|wordprocessing|presentation|powerpoint|opendocument\.text|rtf|text\/plain|markdown/],
];

const EXTENSIONS: KindPatterns = [
  ["pdf", /\.pdf$/],
  ["archive", /\.(zip|rar|7z|tar|gz|tgz|bz2|xz)$/],
  ["spreadsheet", /\.(xlsx?|csv|tsv|ods|numbers)$/],
  ["document", /\.(docx?|odt|rtf|txt|md|pages|pptx?|key)$/],
  [
    "code",
    /\.(m?[jt]sx?|json|html?|css|scss|py|rb|go|rs|java|kt|swift|c|cc|cpp|h|cs|php|sh|ya?ml|toml|sql|xml)$/,
  ],
  ["audio", /\.(mp3|wav|ogg|oga|m4a|flac|aac|opus)$/],
  ["video", /\.(mp4|webm|mov|m4v|mkv|avi|ogv)$/],
  ["image", /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|heic)$/],
];

/** Finds the first kind whose pattern fits a text, in capitals or not. */
const kindBy = (patterns: KindPatterns, text = ""): ChatAttachmentFileKind | undefined => {
  const name = text.toLowerCase();
  return patterns.find(([, pattern]) => pattern.test(name))?.[0];
};

/** File kind (icon choice) from a MIME type and / or a file name. The MIME type counts first. */
export function inferChatAttachmentFileKind(mimeType?: string, name?: string): ChatAttachmentFileKind {
  return kindBy(MIME_TYPES, mimeType) ?? kindBy(EXTENSIONS, name) ?? "generic";
}

/** Whether something is seen or heard, and not read. */
export const isMedia = (type: string | undefined): type is "image" | "video" | "audio" =>
  type === "image" || type === "video" || type === "audio";

/** The broad type of a file of a certain kind. */
export const mediaTypeOf = (kind: ChatAttachmentFileKind): ChatAttachmentMediaType => {
  if (isMedia(kind)) return kind;
  return kind === "generic" ? "unknown" : "document";
};

const UNITS = ["B", "KB", "MB", "GB"];

/** `bytes` as `B` / `KB` / `MB` / `GB` (1024 steps, one decimal under 10); `""` without a size. */
export function formatChatAttachmentSize(bytes?: number): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return "";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  return `${value.toFixed(digits)} ${UNITS[unit]}`;
}
