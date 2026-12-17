-- Weekly beta check. Read only. One row per player with at least one caught word.
-- Compare the same player across weeks. "Later" means a word with a review
-- at least 24h after acquisition that now has a 3+ day review interval.
-- This is a retention signal, not proof of free recall. A word may have had hints.
-- Reviews count all recorded exercises. A free starter word gets an interval
-- but no review and cannot qualify as a later word on its own.
WITH active AS (
  SELECT id, created_at::date AS started, last_seen::date AS last_seen, save,
         save #> '{settings,game,words}' AS words, save #> '{log,days}' AS days
  FROM players
  WHERE jsonb_typeof(save #> '{settings,game,words}') = 'object'
    AND save #> '{settings,game,words}' <> '{}'::jsonb
)
SELECT a.id, a.started, a.last_seen, d.active_days, d.reviews, d.passed,
       (SELECT count(*) FROM jsonb_object_keys(a.words)) AS caught,
       w.later_words, w.most_missed
FROM active a
CROSS JOIN LATERAL (
  SELECT count(*) FILTER (WHERE r > 0 OR xp > 0) AS active_days,
         coalesce(sum(r), 0) AS reviews, coalesce(sum(ok), 0) AS passed
  FROM (
    SELECT CASE WHEN jsonb_typeof(value->'r') = 'number' THEN (value->>'r')::numeric END AS r,
           CASE WHEN jsonb_typeof(value->'ok') = 'number' THEN (value->>'ok')::numeric END AS ok,
           CASE WHEN jsonb_typeof(value->'xp') = 'number' THEN (value->>'xp')::numeric END AS xp
    FROM jsonb_each(CASE WHEN jsonb_typeof(a.days) = 'object' THEN a.days ELSE '{}'::jsonb END)
  ) day
) d
CROSS JOIN LATERAL (
  SELECT count(*) FILTER (WHERE ivl >= 3 AND age_ms >= 86400000) AS later_words,
         (array_agg(word ORDER BY lapses DESC, word) FILTER (WHERE lapses > 0))[1:5] AS most_missed
  FROM (
    SELECT substr(value->>'id', 3) AS word,
           CASE WHEN jsonb_typeof(value->'ivl') = 'number' THEN (value->>'ivl')::numeric END AS ivl,
           CASE WHEN jsonb_typeof(value->'lapses') = 'number' THEN (value->>'lapses')::numeric END AS lapses,
           CASE WHEN jsonb_typeof(value->'t') = 'number' AND jsonb_typeof(value->'created') = 'number'
                THEN (value->>'t')::numeric - (value->>'created')::numeric END AS age_ms
    FROM jsonb_each(a.save)
    WHERE key LIKE 'c%' AND value->>'id' LIKE 'z:%' AND NOT value ? 'del'
      AND a.words ? substr(value->>'id', 3)
  ) cards
) w
ORDER BY a.last_seen DESC, a.id;
