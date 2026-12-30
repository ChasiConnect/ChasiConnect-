-- CashiConnect demo seed (PostgreSQL)
-- Safe to import more than once: existing rows are preserved and demo rows are reused.
-- Run from the project root:
--   psql -h localhost -U postgres -d cashiConnect -f database/demo-seed.sql
-- Demo login password for the four demo accounts: DemoPass123!

BEGIN;

DO $seed$
DECLARE
  rec record;
  v_user_id integer;
  v_admin_user_id integer;
  v_farmer_user_id integer;
  v_investor_user_id integer;
  v_landowner_user_id integer;
  v_phone_number bigint := 1990000001;
  v_phone text;
  v_farmer_profile_id integer;
  v_investor_profile_id integer;
  v_landowner_profile_id integer;
  v_land_1 integer;
  v_land_2 integer;
  v_land_3 integer;
  v_project_approved integer;
  v_project_active integer;
  v_project_completed integer;
  v_investment_completed integer;
  v_investment_active integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM roles WHERE name = 'Admin')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE name = 'Farmer')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE name = 'Investor')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE name = 'Landowner') THEN
    RAISE EXCEPTION 'Seed roles first: Admin, Farmer, Investor, Landowner';
  END IF;

  -- Demo accounts; existing account rows are never changed.
  FOR rec IN
    SELECT * FROM (VALUES
      ('demo.admin@cashiconnect.local', 'Demo Admin', 'Admin'),
      ('demo.farmer@cashiconnect.local', 'Demo Farmer', 'Farmer'),
      ('demo.investor@cashiconnect.local', 'Demo Investor', 'Investor'),
      ('demo.landowner@cashiconnect.local', 'Demo Landowner', 'Landowner')
    ) AS demo(email, full_name, role_name)
  LOOP
    SELECT id INTO v_user_id FROM users WHERE email = rec.email;
    IF v_user_id IS NULL THEN
      LOOP
        v_phone := '0' || v_phone_number::text;
        EXIT WHEN NOT EXISTS (SELECT 1 FROM users WHERE phone = v_phone);
        v_phone_number := v_phone_number + 1;
      END LOOP;
      INSERT INTO users (
        full_name, email, password, phone, status, role_id, email_verified,
        email_verification_token_hash, email_verification_expires_at,
        reset_password_token_hash, reset_password_expires_at, created_at, updated_at
      ) VALUES (
        rec.full_name,
        rec.email,
        '$2b$10$MjPXWywk2dsIFOOYT3vNruxaVNY3m1Nfa6vvhXBlpW8zUUuHn3Gu6',
        v_phone,
        'active',
        (SELECT id FROM roles WHERE name = rec.role_name),
        true, NULL, NULL, NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      ) RETURNING id INTO v_user_id;
      v_phone_number := v_phone_number + 1;
    END IF;

    CASE rec.role_name
      WHEN 'Admin' THEN v_admin_user_id := v_user_id;
      WHEN 'Farmer' THEN v_farmer_user_id := v_user_id;
      WHEN 'Investor' THEN v_investor_user_id := v_user_id;
      WHEN 'Landowner' THEN v_landowner_user_id := v_user_id;
    END CASE;
  END LOOP;

  -- One demo profile for each member role.
  SELECT id INTO v_farmer_profile_id FROM farmer_profiles WHERE user_id = v_farmer_user_id;
  IF v_farmer_profile_id IS NULL THEN
    INSERT INTO farmer_profiles (user_id, experience_years, specialization, bio, address, verification_status, created_at, updated_at)
    VALUES (v_farmer_user_id, 7, 'Rice and vegetable farming', 'Demo farmer profile for UI and API development.', 'Rangpur, Bangladesh', 'verified', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_farmer_profile_id;
  END IF;

  SELECT id INTO v_investor_profile_id FROM investor_profiles WHERE user_id = v_investor_user_id;
  IF v_investor_profile_id IS NULL THEN
    INSERT INTO investor_profiles (user_id, address, occupation, investment_interest, bio, created_at, updated_at)
    VALUES (v_investor_user_id, 'Dhaka, Bangladesh', 'Business owner', 'Sustainable agriculture', 'Demo investor profile.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_investor_profile_id;
  END IF;

  SELECT id INTO v_landowner_profile_id FROM landowner_profiles WHERE user_id = v_landowner_user_id;
  IF v_landowner_profile_id IS NULL THEN
    INSERT INTO landowner_profiles (user_id, address, occupation, bio, created_at, updated_at)
    VALUES (v_landowner_user_id, 'Rangpur, Bangladesh', 'Landowner', 'Demo landowner profile.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_landowner_profile_id;
  END IF;

  -- Demo lands.
  SELECT id INTO v_land_1 FROM lands WHERE landowner_id = v_landowner_profile_id AND land_name = 'Demo North Field';
  IF v_land_1 IS NULL THEN
    INSERT INTO lands (landowner_id, land_name, location, land_size, size_unit, soil_type, rental_price, description, availability_status, created_at, updated_at)
    VALUES (v_landowner_profile_id, 'Demo North Field', 'Rangpur, Bangladesh', 3.50, 'bigha', 'Loamy', 18000, 'Demo land reserved for an approved farming project.', 'reserved', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_land_1;
  END IF;

  SELECT id INTO v_land_2 FROM lands WHERE landowner_id = v_landowner_profile_id AND land_name = 'Demo River Field';
  IF v_land_2 IS NULL THEN
    INSERT INTO lands (landowner_id, land_name, location, land_size, size_unit, soil_type, rental_price, description, availability_status, created_at, updated_at)
    VALUES (v_landowner_profile_id, 'Demo River Field', 'Patuakhali, Bangladesh', 2.00, 'acre', 'Silty', 24000, 'Demo land used by an active farming project.', 'occupied', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_land_2;
  END IF;

  SELECT id INTO v_land_3 FROM lands WHERE landowner_id = v_landowner_profile_id AND land_name = 'Demo South Field';
  IF v_land_3 IS NULL THEN
    INSERT INTO lands (landowner_id, land_name, location, land_size, size_unit, soil_type, rental_price, description, availability_status, created_at, updated_at)
    VALUES (v_landowner_profile_id, 'Demo South Field', 'Barishal, Bangladesh', 1.75, 'bigha', 'Clay loam', 15000, 'Demo available land for hiring requests.', 'available', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_land_3;
  END IF;

  -- Projects are linked only to these demo lands; existing legacy projects remain untouched.
  SELECT id INTO v_project_approved FROM farming_projects WHERE farmer_id = v_farmer_profile_id AND title = 'Demo Tomato Project';
  IF v_project_approved IS NULL THEN
    INSERT INTO farming_projects (farmer_id, land_id, title, crop_name, description, required_funding, start_date, end_date, status, approved_by, created_at, updated_at)
    VALUES (v_farmer_profile_id, v_land_1, 'Demo Tomato Project', 'Tomato', 'Approved sample project for investor screens.', 300000, DATE '2026-11-01', DATE '2027-03-31', 'approved', v_admin_user_id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_project_approved;
  END IF;

  SELECT id INTO v_project_active FROM farming_projects WHERE farmer_id = v_farmer_profile_id AND title = 'Demo Rice Project';
  IF v_project_active IS NULL THEN
    INSERT INTO farming_projects (farmer_id, land_id, title, crop_name, description, required_funding, start_date, end_date, status, approved_by, created_at, updated_at)
    VALUES (v_farmer_profile_id, v_land_2, 'Demo Rice Project', 'Rice', 'Active sample project with progress and harvest records.', 450000, DATE '2026-10-01', DATE '2027-04-30', 'active', v_admin_user_id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_project_active;
  END IF;

  SELECT id INTO v_project_completed FROM farming_projects WHERE farmer_id = v_farmer_profile_id AND title = 'Demo Wheat Project';
  IF v_project_completed IS NULL THEN
    INSERT INTO farming_projects (farmer_id, land_id, title, crop_name, description, required_funding, start_date, end_date, status, approved_by, created_at, updated_at)
    VALUES (v_farmer_profile_id, v_land_3, 'Demo Wheat Project', 'Wheat', 'Completed sample project for return screens.', 200000, DATE '2026-06-01', DATE '2026-10-31', 'completed', v_admin_user_id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO v_project_completed;
  END IF;

  -- Images use public placeholder URLs; these are database demo values, not uploaded local files.
  IF NOT EXISTS (SELECT 1 FROM land_images WHERE land_id = v_land_1 AND image_url = 'https://placehold.co/900x600/png?text=Demo+North+Field') THEN
    INSERT INTO land_images (land_id, image_url, created_at) VALUES (v_land_1, 'https://placehold.co/900x600/png?text=Demo+North+Field', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM land_images WHERE land_id = v_land_2 AND image_url = 'https://placehold.co/900x600/png?text=Demo+River+Field') THEN
    INSERT INTO land_images (land_id, image_url, created_at) VALUES (v_land_2, 'https://placehold.co/900x600/png?text=Demo+River+Field', CURRENT_TIMESTAMP);
  END IF;

  -- Project updates and harvest records.
  IF NOT EXISTS (SELECT 1 FROM project_updates WHERE project_id = v_project_approved AND milestone = 'Seedling preparation') THEN
    INSERT INTO project_updates (project_id, progress_percentage, milestone, description, expense_amount, update_date, created_at)
    VALUES (v_project_approved, 25, 'Seedling preparation', 'Seedlings prepared and irrigation lines checked.', 18000, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM project_updates WHERE project_id = v_project_active AND milestone = 'First field inspection') THEN
    INSERT INTO project_updates (project_id, progress_percentage, milestone, description, expense_amount, update_date, created_at)
    VALUES (v_project_active, 65, 'First field inspection', 'Crop growth is healthy after field inspection.', 42000, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM project_updates WHERE project_id = v_project_completed AND milestone = 'Harvest completed') THEN
    INSERT INTO project_updates (project_id, progress_percentage, milestone, description, expense_amount, update_date, created_at)
    VALUES (v_project_completed, 100, 'Harvest completed', 'Demo harvest and sale have been recorded.', 65000, CURRENT_TIMESTAMP - INTERVAL '20 days', CURRENT_TIMESTAMP);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM harvests WHERE project_id = v_project_active AND description = 'Demo rice harvest record') THEN
    INSERT INTO harvests (project_id, quantity, unit, sold_quantity, selling_price_per_unit, harvest_date, description, created_at)
    VALUES (v_project_active, 900, 'kg', 700, 62, CURRENT_DATE - 3, 'Demo rice harvest record', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM harvests WHERE project_id = v_project_completed AND description = 'Demo wheat harvest record') THEN
    INSERT INTO harvests (project_id, quantity, unit, sold_quantity, selling_price_per_unit, harvest_date, description, created_at)
    VALUES (v_project_completed, 1200, 'kg', 1100, 48, CURRENT_DATE - 18, 'Demo wheat harvest record', CURRENT_TIMESTAMP);
  END IF;

  -- Confirmed investments, successful payments, and returns.
  SELECT id INTO v_investment_completed FROM investments WHERE investor_id = v_investor_profile_id AND project_id = v_project_completed;
  IF v_investment_completed IS NULL THEN
    INSERT INTO investments (investor_id, project_id, amount, status, invested_at, created_at)
    VALUES (v_investor_profile_id, v_project_completed, 150000, 'confirmed', CURRENT_TIMESTAMP - INTERVAL '5 months', CURRENT_TIMESTAMP)
    RETURNING id INTO v_investment_completed;
  END IF;

  SELECT id INTO v_investment_active FROM investments WHERE investor_id = v_investor_profile_id AND project_id = v_project_active;
  IF v_investment_active IS NULL THEN
    INSERT INTO investments (investor_id, project_id, amount, status, invested_at, created_at)
    VALUES (v_investor_profile_id, v_project_active, 100000, 'confirmed', CURRENT_TIMESTAMP - INTERVAL '2 months', CURRENT_TIMESTAMP)
    RETURNING id INTO v_investment_active;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM investment_transactions WHERE transaction_reference = 'DEMO-CC-WHEAT-001') THEN
    INSERT INTO investment_transactions (investment_id, transaction_reference, amount, payment_method, payment_status, transaction_date, created_at)
    VALUES (v_investment_completed, 'DEMO-CC-WHEAT-001', 150000, 'Bank', 'success', CURRENT_TIMESTAMP - INTERVAL '5 months', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM investment_transactions WHERE transaction_reference = 'DEMO-CC-RICE-001') THEN
    INSERT INTO investment_transactions (investment_id, transaction_reference, amount, payment_method, payment_status, transaction_date, created_at)
    VALUES (v_investment_active, 'DEMO-CC-RICE-001', 100000, 'bKash', 'success', CURRENT_TIMESTAMP - INTERVAL '2 months', CURRENT_TIMESTAMP);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM investment_returns WHERE investment_id = v_investment_completed AND return_type = 'principal') THEN
    INSERT INTO investment_returns (investment_id, return_amount, return_type, status, paid_at, created_at)
    VALUES (v_investment_completed, 150000, 'principal', 'paid', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM investment_returns WHERE investment_id = v_investment_completed AND return_type = 'profit') THEN
    INSERT INTO investment_returns (investment_id, return_amount, return_type, status, paid_at, created_at)
    VALUES (v_investment_completed, 28000, 'profit', 'pending', NULL, CURRENT_TIMESTAMP);
  END IF;

  -- Hiring request, reports, and admin activity log.
  IF NOT EXISTS (SELECT 1 FROM hiring_requests WHERE farmer_id = v_farmer_profile_id AND land_id = v_land_3 AND job_title = 'Demo seasonal harvest help') THEN
    INSERT INTO hiring_requests (farmer_id, land_id, job_title, description, proposed_salary, status, created_at, updated_at)
    VALUES (v_farmer_profile_id, v_land_3, 'Demo seasonal harvest help', 'Looking for help with seasonal field preparation.', 12000, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM reports WHERE reporter_id = v_investor_user_id AND project_id = v_project_active AND subject = 'Demo project report') THEN
    INSERT INTO reports (reporter_id, reported_user_id, project_id, subject, description, status, admin_note, created_at)
    VALUES (v_investor_user_id, NULL, v_project_active, 'Demo project report', 'Sample project report for the admin reports screen.', 'pending', NULL, CURRENT_TIMESTAMP);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM reports WHERE reporter_id = v_landowner_user_id AND reported_user_id = v_farmer_user_id AND subject = 'Demo user report') THEN
    INSERT INTO reports (reporter_id, reported_user_id, project_id, subject, description, status, admin_note, created_at)
    VALUES (v_landowner_user_id, v_farmer_user_id, NULL, 'Demo user report', 'Sample user report for the admin reports screen.', 'reviewing', 'Demo note for UI display.', CURRENT_TIMESTAMP);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM activity_log WHERE admin_id = v_admin_user_id AND entity_type = 'project' AND entity_id = v_project_approved AND action = 'Demo project approved') THEN
    INSERT INTO activity_log (admin_id, action, entity_type, entity_id, created_at)
    VALUES (v_admin_user_id, 'Demo project approved', 'project', v_project_approved, CURRENT_TIMESTAMP);
  END IF;
END
$seed$;

COMMIT;
