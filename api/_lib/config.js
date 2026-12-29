// Non-secret limits. Invalid settings fall back to a usable, bounded default.
export function limit(name, fallback, min = 1, max = 100000) {
  const n = Number(process.env[name]);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback;
}

export const limits = () => ({
  bodyBytes: limit('CL_BODY_MAX_BYTES', 65536, 8192, 262144),
  entryRead: limit('CL_ENTRY_READ_PER_MINUTE', 300),
  entryWrite: limit('CL_ENTRY_WRITE_PER_MINUTE', 120),
  cacheKeys: limit('CL_LIMIT_CACHE_KEYS', 10000, 100, 100000),
  healthSeconds: limit('CL_HEALTH_CACHE_SECONDS', 60, 5, 3600),
  // Read side of ratings and lamp counts: re-read the database at most this often per warm instance (11/16 Neon cost).
  countsSeconds: limit('CL_COUNTS_CACHE_SECONDS', 1800, 0, 86400),
  countsRetrySeconds: limit('CL_COUNTS_RETRY_SECONDS', 60, 1, 3600),
  // Mail is the one thing here that can turn into a bill. 30 a day (900 a month at most) stays well under
  // half of a free tier (Resend: 100 a day / 3,000 a month) and is a small share of the shared Postmark plan.
  // A join is 2 mails (code + welcome), an application 1; 6 per address per day leaves room for a resend.
  mailDay: limit('CL_MAIL_GLOBAL_PER_DAY', 30, 1, 1000),
  mailEmailDay: limit('CL_MAIL_EMAIL_PER_DAY', 6, 1, 50),
  mailEmailBurst: limit('CL_MAIL_EMAIL_PER_10_MINUTES', 3, 1, 20),
  // 2026-11-13 audit: one network address cannot take the whole day's mail budget (register + submit share it).
  mailIpDay: limit('CL_MAIL_REQUESTS_PER_ADDRESS_PER_DAY', 10, 1, 1000),
  register: limit('CL_REGISTER_PER_10_MINUTES', 20),
  submit: limit('CL_SUBMIT_PER_10_MINUTES', 10),
  confirm: limit('CL_CONFIRM_PER_10_MINUTES', 60),
  ratings: limit('CL_RATINGS_PER_10_MINUTES', 60),
  devices: limit('CL_RATING_DEVICES_PER_ADDRESS', 5, 1, 100),
  tributes: limit('CL_TRIBUTES_PER_10_MINUTES', 30),
  lamps: limit('CL_LAMPS_PER_10_MINUTES', 6),
  // Cores (2026-12-30, docs/cores.md): what one text, one layer, one core and the whole library may hold (characters, bytes).
  coreName: limit('CL_CORES_NAME', 60, 1, 200),
  coreLine: limit('CL_CORES_LINE', 140, 1, 1000),
  coreBy: limit('CL_CORES_BY', 24, 1, 100),
  coreWords: limit('CL_CORES_WORDS', 4000, 1, 8000),
  coreWhy: limit('CL_CORES_WHY', 400, 1, 2000),
  coreFiles: limit('CL_CORES_FILES_PER_LAYER', 9, 1, 20),
  coreFileBytes: limit('CL_CORES_FILE_BYTES', 1400000, 1000, 3000000),
  coreTextBytes: limit('CL_CORES_TEXT_BYTES', 200000, 1000, 1000000),
  coreBytes: limit('CL_CORES_CORE_BYTES', 25000000, 1000, 100000000),
  coreMaxBytes: limit('CL_CORES_MAX_BYTES', 300000000, 1000, 10000000000),
  coreDayBytes: limit('CL_CORES_DAY_BYTES', 80000000, 1000, 10000000000), // so that nobody can fill the whole of it in one night
  // A whole core travels in one answer, as JSON and as a page; the host cuts answers off at 4.5 MB.
  coreLayers: limit('CL_CORES_LAYERS_PER_CORE', 2000, 1, 9999),
  coreObjectBytes: limit('CL_CORES_OBJECT_BYTES', 2500000, 1000, 4000000),
  // Per address; offers also per core. Offers wait in a queue of their own.
  coreNewDay: limit('CL_CORES_NEW_PER_DAY', 6, 1, 1000),
  coreFilesDay: limit('CL_CORES_FILES_PER_DAY', 120, 1, 10000),
  coreLayersBurst: limit('CL_CORES_LAYERS_PER_10_MINUTES', 20, 1, 1000),
  coreOffersDay: limit('CL_CORES_OFFERS_PER_DAY', 5, 1, 1000),
  coreOffersWaiting: limit('CL_CORES_OFFERS_WAITING', 30, 1, 1000),
  coreLamps: limit('CL_CORES_LAMPS_PER_10_MINUTES', 30, 1, 1000),
  coreReportsDay: limit('CL_CORES_REPORTS_PER_DAY', 10, 1, 1000),
  coreReportsHide: limit('CL_CORES_REPORTS_TO_HIDE', 3, 1, 100),
  coreZips: limit('CL_CORES_ZIPS_PER_10_MINUTES', 10, 1, 1000),
});

export function mailPaused() { return /^(1|true|yes)$/i.test(process.env.CL_MAIL_PAUSED || ''); }
