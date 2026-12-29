-- For the record: the same tables api/_lib/cores-store.js makes by itself when the first core is written, once per warm
-- instance and only if they are missing (tests/cores.test.mjs compares the two). Running it by hand first is safe but not needed.
-- Additive: no existing table or row is touched. IF NOT EXISTS does not repair a table that is there in another shape.
BEGIN;
-- A wish or a stone. key_hash is all that is kept of its owner's key. state: link, asked, open, hidden, gone; was: what it was before
-- it was hidden. wall: the words and the picture a person here has read, and read_n how many layers there were then.
CREATE TABLE IF NOT EXISTS cores (
  id text PRIMARY KEY,
  key_hash text NOT NULL,
  kind text NOT NULL,
  sort text,
  name text NOT NULL,
  line text NOT NULL DEFAULT '',
  born text,
  died text,
  by_name text,
  locale text NOT NULL DEFAULT 'zh',
  state text NOT NULL DEFAULT 'link',
  was text,
  adds boolean NOT NULL DEFAULT true,
  done text,
  done_at timestamptz,
  from_id text,
  head text NOT NULL,
  count integer NOT NULL DEFAULT 0,
  read_n integer NOT NULL DEFAULT 0,
  wall jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cores_wall ON cores (kind, created_at DESC) WHERE state = 'open';
CREATE INDEX IF NOT EXISTS cores_from ON cores (from_id) WHERE from_id IS NOT NULL;
-- Layer n is a git commit, and sha is its id. Rows are only ever added.
CREATE TABLE IF NOT EXISTS core_layers (
  core text NOT NULL,
  n integer NOT NULL,
  sha text NOT NULL,
  at timestamptz NOT NULL,
  day text,
  words text NOT NULL DEFAULT '',
  by_name text,
  guest boolean NOT NULL DEFAULT false,
  readme boolean NOT NULL DEFAULT false,
  about jsonb,
  files jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY (core, n)
);
-- Pictures, sound and texts under git's own id, each with the core it belongs to. kept: part of a layer. guest: sent without the key.
CREATE TABLE IF NOT EXISTS core_blobs (
  core text NOT NULL,
  id text NOT NULL,
  type text NOT NULL,
  size integer NOT NULL,
  w integer,
  h integer,
  data bytea NOT NULL,
  guest boolean NOT NULL DEFAULT false,
  kept boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (core, id)
);
CREATE INDEX IF NOT EXISTS core_blobs_loose ON core_blobs (created_at) WHERE NOT kept;
-- Layers offered by visitors, until the owner says yes or no, or fourteen days have passed.
CREATE TABLE IF NOT EXISTS core_offers (
  id text PRIMARY KEY,
  core text NOT NULL,
  words text NOT NULL DEFAULT '',
  day text,
  by_name text,
  files jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS core_offers_core ON core_offers (core, created_at);
-- One lamp per device and day, also for the library's own cores. device is a hash that holds the core too.
CREATE TABLE IF NOT EXISTS core_lamps (
  core text NOT NULL,
  device text NOT NULL,
  day date NOT NULL,
  PRIMARY KEY (core, device, day)
);
-- One report per address; three that nobody here has read hide a core.
CREATE TABLE IF NOT EXISTS core_reports (
  core text NOT NULL,
  ip_hash text NOT NULL,
  why text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  PRIMARY KEY (core, ip_hash)
);
COMMIT;
