-- Apply to an isolated local/Preview database first. Production is a separate release step.
-- The race_timer plugin owns the records; these tables are a mirror replaced per course by the webhook.
CREATE TABLE IF NOT EXISTS time_attack_courses (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 32),
  mode TEXT CHECK (mode IN ('TIME_ATTACK', 'RACE')),
  laps INTEGER CHECK (laps BETWEEN 1 AND 1000),
  checkpoints INTEGER CHECK (checkpoints BETWEEN 0 AND 1000),
  ordered_checkpoints INTEGER CHECK (ordered_checkpoints IN (0, 1)),
  generated_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1))
);

CREATE TABLE IF NOT EXISTS time_attack_records (
  course_id TEXT NOT NULL REFERENCES time_attack_courses (id),
  uuid TEXT NOT NULL CHECK (length(uuid) = 36),
  laps INTEGER NOT NULL CHECK (laps BETWEEN 1 AND 1000),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 16),
  total_ms INTEGER NOT NULL CHECK (total_ms BETWEEN 1 AND 86400000),
  recorded_at INTEGER NOT NULL,
  skin TEXT CHECK (
    skin IS NULL OR (length(skin) BETWEEN 32 AND 64 AND skin NOT GLOB '*[^0-9a-f]*')
  ),
  PRIMARY KEY (course_id, uuid, laps)
);
CREATE INDEX IF NOT EXISTS time_attack_records_ranking ON time_attack_records (course_id, laps, total_ms, recorded_at, uuid);

CREATE TABLE IF NOT EXISTS time_attack_segment_bests (
  course_id TEXT NOT NULL REFERENCES time_attack_courses (id),
  uuid TEXT NOT NULL CHECK (length(uuid) = 36),
  segment INTEGER NOT NULL CHECK (segment BETWEEN 0 AND 1000),
  ms INTEGER NOT NULL CHECK (ms BETWEEN 1 AND 86400000),
  PRIMARY KEY (course_id, uuid, segment)
);
CREATE INDEX IF NOT EXISTS time_attack_segment_bests_segment ON time_attack_segment_bests (course_id, segment, ms);

-- Total-time WR history for every lap count. Several rows may share achieved_at.
CREATE TABLE IF NOT EXISTS time_attack_wr_history (
  course_id TEXT NOT NULL REFERENCES time_attack_courses (id),
  laps INTEGER NOT NULL CHECK (laps BETWEEN 1 AND 1000),
  achieved_at INTEGER NOT NULL CHECK (achieved_at >= 0),
  uuid TEXT NOT NULL CHECK (length(uuid) = 36),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 16),
  total_ms INTEGER NOT NULL CHECK (total_ms BETWEEN 1 AND 86400000),
  PRIMARY KEY (course_id, laps, achieved_at, uuid)
);
CREATE INDEX IF NOT EXISTS time_attack_wr_history_course ON time_attack_wr_history (course_id, laps, achieved_at, total_ms);
