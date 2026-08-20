REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_level_unlocked(uuid, public.skill_level) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_recipe(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_recipe(uuid) TO authenticated;