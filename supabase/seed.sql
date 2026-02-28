-- ============================================================
-- TOKKA MMS — Seed Data
-- Run AFTER migration.sql and AFTER creating the 4 test users
-- Replace UUID placeholders with real user IDs from Auth > Users
-- ============================================================

-- ============================================================
-- PROFILES (match these UUIDs to your Auth users)
-- ============================================================
-- Replace these with your actual user UUIDs from Supabase Auth > Users
-- User 1: roni@tokka.co.id (admin)
-- User 2: budi@tokka.co.id (technician)
-- User 3: ahmad@tokka.co.id (technician)
-- User 4: siti@tokka.co.id (technician)

insert into public.profiles (id, name, role) values
  ('00000000-0000-0000-0000-000000000001', 'Roni Ang', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'Budi Santoso', 'technician'),
  ('00000000-0000-0000-0000-000000000003', 'Ahmad Wijaya', 'technician'),
  ('00000000-0000-0000-0000-000000000004', 'Siti Rahayu', 'technician')
on conflict (id) do update set name = excluded.name, role = excluded.role;

-- ============================================================
-- MACHINES
-- ============================================================
insert into public.machines (id, name, model, serial_number, location, status, notes) values
  ('m1000000-0000-0000-0000-000000000001', 'Wire Drawing Machine #1', 'WDM-500A', 'WD-2019-001', 'Building A, Line 1', 'running', 'Primary wire drawing machine. Capacity: 500kg/hr'),
  ('m1000000-0000-0000-0000-000000000002', 'Wire Drawing Machine #2', 'WDM-500A', 'WD-2019-002', 'Building A, Line 2', 'maintenance_due', 'Due for bearing replacement'),
  ('m1000000-0000-0000-0000-000000000003', 'Nail Making Machine #1', 'NM-200B', 'NM-2020-001', 'Building B, Line 1', 'running', 'Produces 2-inch wire nails'),
  ('m1000000-0000-0000-0000-000000000004', 'Nail Making Machine #2', 'NM-200B', 'NM-2020-002', 'Building B, Line 2', 'breakdown', 'Motor failure — awaiting spare parts'),
  ('m1000000-0000-0000-0000-000000000005', 'Coil Winding Machine', 'CW-100', 'CW-2021-001', 'Building C', 'running', 'Wire coiling and packaging')
on conflict (id) do nothing;

-- ============================================================
-- WORK ORDERS
-- ============================================================
insert into public.work_orders (id, machine_id, created_by, assigned_to, issue_type, priority, status, description, created_at) values
  ('w1000000-0000-0000-0000-000000000001', 'm1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'electrical', 'critical', 'open', 'Main motor tripped and will not restart. Error code E-05 on panel display. Machine has been down since morning shift.', now() - interval '4 hours'),
  ('w1000000-0000-0000-0000-000000000002', 'm1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'mechanical', 'high', 'in_progress', 'Unusual vibration and noise from main bearing housing. Vibration level exceeds 12mm/s. Schedule bearing replacement ASAP.', now() - interval '2 days'),
  ('w1000000-0000-0000-0000-000000000003', 'm1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', null, 'mechanical', 'medium', 'open', 'Wire guide rollers showing wear. Surface roughness affecting wire quality. Need replacement during next planned downtime.', now() - interval '1 day'),
  ('w1000000-0000-0000-0000-000000000004', 'm1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'instrumentation', 'medium', 'in_progress', 'Nail length sensor giving inconsistent readings. Output variance ±3mm vs spec ±0.5mm. Calibration and sensor check required.', now() - interval '6 hours'),
  ('w1000000-0000-0000-0000-000000000005', 'm1000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'hydraulic', 'low', 'open', 'Minor hydraulic oil leak at clamping cylinder rod seal. Slow drip, not affecting production yet. Schedule seal replacement.', now() - interval '3 days'),
  ('w1000000-0000-0000-0000-000000000006', 'm1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000003', 'electrical', 'high', 'closed', 'PLC communication fault causing intermittent stops. Replaced faulty network switch. Tested for 4 hours — stable.', now() - interval '5 days'),
  ('w1000000-0000-0000-0000-000000000007', 'm1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'mechanical', 'medium', 'closed', 'Cutter blade dull causing burrs on nail heads. Replaced cutter blade set. QC verified — nail quality within spec.', now() - interval '7 days'),
  ('w1000000-0000-0000-0000-000000000008', 'm1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', null, 'mechanical', 'high', 'on_hold', 'Gearbox oil temperature running high at 85°C (normal max 75°C). Awaiting oil cooler spare parts from supplier. ETA 3 days.', now() - interval '1 day'),
  ('w1000000-0000-0000-0000-000000000009', 'm1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'electrical', 'critical', 'in_progress', 'Motor winding insulation resistance low (50MΩ, min spec 100MΩ). Suspect moisture ingress. Drying out motor with heat lamp.', now() - interval '2 hours'),
  ('w1000000-0000-0000-0000-000000000010', 'm1000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004', 'pneumatic', 'low', 'open', 'Air cylinder on coil ejector slow to extend. Likely worn seals or insufficient air pressure. Check pressure regulator and cylinder seals.', now() - interval '12 hours')
on conflict (id) do nothing;

-- ============================================================
-- PM SCHEDULES
-- ============================================================
insert into public.pm_schedules (id, machine_id, task_name, frequency, next_due, last_completed, status, notes) values
  ('p1000000-0000-0000-0000-000000000001', 'm1000000-0000-0000-0000-000000000001', 'Lubricate wire guide bearings', 'weekly', now() + interval '3 days', now() - interval '4 days', 'pending', 'Use Mobil SHC 630 grease. 2 shots per bearing, 6 bearings total.'),
  ('p1000000-0000-0000-0000-000000000002', 'm1000000-0000-0000-0000-000000000001', 'Check and clean drawing dies', 'monthly', now() - interval '2 days', now() - interval '32 days', 'overdue', 'Inspect for wear, clean with diesel, measure die diameter'),
  ('p1000000-0000-0000-0000-000000000003', 'm1000000-0000-0000-0000-000000000002', 'Replace main bearing housing grease', 'monthly', now() - interval '5 days', now() - interval '35 days', 'overdue', 'CRITICAL — bearing showing wear, do not skip'),
  ('p1000000-0000-0000-0000-000000000004', 'm1000000-0000-0000-0000-000000000003', 'Inspect and sharpen cutter blades', 'weekly', now() + interval '2 days', now() - interval '5 days', 'pending', 'Check blade edge, replace if radius > 0.5mm'),
  ('p1000000-0000-0000-0000-000000000005', 'm1000000-0000-0000-0000-000000000003', 'Full gearbox oil change', 'quarterly', now() + interval '45 days', now() - interval '45 days', 'pending', 'Use Shell Omala S2 G 220, 15 liters'),
  ('p1000000-0000-0000-0000-000000000006', 'm1000000-0000-0000-0000-000000000004', 'Motor insulation resistance test', 'monthly', now() - interval '1 day', now() - interval '31 days', 'overdue', 'Min acceptable: 100MΩ. Log results in maintenance book.'),
  ('p1000000-0000-0000-0000-000000000007', 'm1000000-0000-0000-0000-000000000005', 'Calibrate coil weight sensor', 'monthly', now() + interval '10 days', now() - interval '20 days', 'pending', 'Use 10kg test weight. Tolerance ±50g.')
on conflict (id) do nothing;

-- ============================================================
-- DOWNTIME LOGS
-- ============================================================
insert into public.downtime_logs (id, machine_id, logged_by, reason, started_at, ended_at, duration_minutes) values
  ('d1000000-0000-0000-0000-000000000001', 'm1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000002', 'Main motor failure — E-05 fault code. Awaiting electrician assessment.', now() - interval '4 hours', null, null),
  ('d1000000-0000-0000-0000-000000000002', 'm1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 'Planned stop for bearing inspection. Vibration exceeded threshold.', now() - interval '3 days', now() - interval '2 days 20 hours', 120),
  ('d1000000-0000-0000-0000-000000000003', 'm1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', 'PLC communication fault — intermittent stops affecting production line.', now() - interval '5 days 2 hours', now() - interval '5 days', 120),
  ('d1000000-0000-0000-0000-000000000004', 'm1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 'Cutter blade replacement — scheduled during lunch break.', now() - interval '7 days 1 hour', now() - interval '7 days', 60)
on conflict (id) do nothing;
