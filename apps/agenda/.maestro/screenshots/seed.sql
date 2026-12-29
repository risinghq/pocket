-- A month of events around Wednesday 26 August 2026. Times are the phone's;
-- 'utc' turns them into the instants the store keeps. All-day events are kept
-- as UTC midnights, so theirs have no 'utc'.
INSERT OR REPLACE INTO settings (key, value) VALUES ('onboarded', 'true');

CREATE TEMP TABLE timed (
  id, title, calendar, day, starts, ends, every, interval, count, location, link, guests
);

INSERT INTO timed VALUES
  ('retro',   'Retro',                 'work',     '2026-07-24', '11:00', '12:00', 'week', 1, NULL, '', '', '[]'),
  ('gym',     'Gimnasio con Sam',      'family',   '2026-08-13', '19:00', '20:00', 'week', 2, 5, 'Parque Kennedy', '', '["Sam"]'),
  ('design',  'Diseño del proyecto',   'work',     '2026-08-27', '15:00', '16:00', NULL, 1, NULL, '', 'https://meet.example/abc', '["Ana Ruiz","Sam"]'),
  ('review',  'Comité',                'personal', '2026-08-27', '15:30', '16:30', NULL, 1, NULL, 'Sala 2', '', '[]'),
  ('lunch1',  'Almuerzo con Luis',     'personal', '2026-08-05', '13:00', '14:00', NULL, 1, NULL, '', '', '["Luis"]'),
  ('lunch2',  'Almuerzo con Marta',    'personal', '2026-08-28', '13:00', '14:00', NULL, 1, NULL, 'La Mar', '', '["Marta"]'),
  ('focus1',  'Bloque de trabajo',     'personal', '2026-08-04', '09:00', '10:30', NULL, 1, NULL, '', '', '[]'),
  ('focus2',  'Bloque de trabajo',     'personal', '2026-08-04', '11:00', '12:30', NULL, 1, NULL, '', '', '[]'),
  ('focus3',  'Bloque de trabajo',     'personal', '2026-08-04', '15:00', '16:30', NULL, 1, NULL, '', '', '[]'),
  ('team1',   'Equipo',                'work',     '2026-08-06', '10:00', '11:00', 'week', 2, NULL, '', '', '["Ana Ruiz","Luis","Sam"]'),
  ('doctor',  'Doctor',                'health',   '2026-08-24', '08:30', '09:15', NULL, 1, NULL, 'Clínica', '', '[]'),
  ('dentist', 'Dentista',              'health',   '2026-08-12', '17:00', '18:00', NULL, 1, NULL, '', '', '[]'),
  ('today',   'Llamada con el cliente','work',     '2026-08-26', '11:30', '12:15', NULL, 1, NULL, '', 'https://meet.example/xyz', '["Ana Ruiz"]');

INSERT INTO events (
  id, kind, title, calendar_id, start_at, end_at, all_day,
  every, every_interval, every_count, reminders, location, link, guests
)
SELECT
  id, 'event', title, calendar,
  strftime('%s', day || ' ' || starts, 'utc') * 1000,
  strftime('%s', day || ' ' || ends, 'utc') * 1000,
  0, every, interval, count, '[30]', location, link, guests
FROM timed;

INSERT INTO events (id, kind, title, calendar_id, start_at, end_at, all_day, every, reminders)
VALUES
  ('trip', 'event', 'Viaje a Cusco', 'family',
    strftime('%s', '2026-08-18') * 1000, strftime('%s', '2026-08-21') * 1000, 1, NULL, '[]'),
  ('jane', 'birthday', 'Juana', 'family',
    strftime('%s', '2026-08-27') * 1000, strftime('%s', '2026-08-28') * 1000, 1, 'year', '[-540]');
