-- 0010_advisor_fixes.sql
-- Revoke direct RPC execution on internal trigger functions in public schema

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.block_immutable_record_mutation() from public, anon, authenticated;
revoke all on function public.guard_constitution_version_immutability() from public, anon, authenticated;
revoke all on function public.guard_constitution_child_immutability() from public, anon, authenticated;
revoke all on function public.guard_member_profile_privileged_fields() from public, anon, authenticated;
