-- Grant schema, table, sequence, and function privileges to Supabase API roles.
-- Row Level Security (RLS) continues to enforce per-user access rules.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
