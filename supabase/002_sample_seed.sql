-- Optional: Sample staff & catalog items for testing before entering real staff list
do $$
declare
  v_event_id uuid;
begin
  select id into v_event_id from secretsanta_events limit 1;

  insert into secretsanta_participants (event_id, display_name, work_mode) values
    (v_event_id, 'Nadeesha', 'OFFICE'),
    (v_event_id, 'Sachini', 'OFFICE'),
    (v_event_id, 'Kasun', 'FACTORY'),
    (v_event_id, 'Tharindu', 'FACTORY'),
    (v_event_id, 'Dilani', 'REMOTE'),
    (v_event_id, 'Nuwan', 'REMOTE')
  on conflict (event_id, display_name) do nothing;

  insert into secretsanta_catalog (event_id, sku, item_name, category, price, in_stock) values
    (v_event_id, 'SKU-101', 'Insulated Stainless Tumbler', 'Useful Accessories', 3500.00, true),
    (v_event_id, 'SKU-102', 'Wooden Desk Organizer Set', 'Useful Accessories', 4200.00, true),
    (v_event_id, 'SKU-103', 'Wireless Mouse & Pad Combo', 'Technology', 4800.00, true),
    (v_event_id, 'SKU-104', 'Festive Gourmet Treat Hamper', 'Food Hamper', 4500.00, true),
    (v_event_id, 'SKU-105', 'Spa & Grooming Gift Box', 'Personal Care', 3900.00, true);
end $$;
