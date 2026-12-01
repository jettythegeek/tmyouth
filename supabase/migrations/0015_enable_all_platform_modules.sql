-- 0015_enable_all_platform_modules.sql
-- Activate all six community governance modules (committees, projects, documents,
-- welfare_cases, dues_and_finance, polls) by default so the platform operates end-to-end.

update public.site_settings
set value = jsonb_build_object(
      'committees', true,
      'projects', true,
      'documents', true,
      'welfare_cases', true,
      'dues_and_finance', true,
      'polls', true
    ),
    updated_at = now()
where key = 'feature_flags';
