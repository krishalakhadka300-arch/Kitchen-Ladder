CREATE TYPE public.skill_level AS ENUM ('beginner', 'expert', 'pro');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_own" ON public.profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TABLE public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  level public.skill_level NOT NULL DEFAULT 'beginner',
  difficulty text NOT NULL DEFAULT 'Easy',
  cook_minutes integer NOT NULL DEFAULT 20,
  image_url text,
  tags text[] NOT NULL DEFAULT '{}',
  ingredients text[] NOT NULL DEFAULT '{}',
  steps text[] NOT NULL DEFAULT '{}',
  is_custom boolean NOT NULL DEFAULT true,
  user_id uuid REFERENCES auth.users ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recipes TO authenticated;
GRANT SELECT ON public.recipes TO anon;
GRANT ALL ON public.recipes TO service_role;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "recipes_select_course" ON public.recipes FOR SELECT USING (is_custom = false);
CREATE POLICY "recipes_select_own" ON public.recipes FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "recipes_insert_own" ON public.recipes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND is_custom = true);
CREATE POLICY "recipes_update_own" ON public.recipes FOR UPDATE TO authenticated USING (user_id = auth.uid() AND is_custom = true) WITH CHECK (user_id = auth.uid() AND is_custom = true);
CREATE POLICY "recipes_delete_own" ON public.recipes FOR DELETE TO authenticated USING (user_id = auth.uid() AND is_custom = true);

CREATE TABLE public.recipe_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  recipe_id uuid NOT NULL REFERENCES public.recipes ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, recipe_id)
);
GRANT SELECT, INSERT, DELETE ON public.recipe_completions TO authenticated;
GRANT ALL ON public.recipe_completions TO service_role;
ALTER TABLE public.recipe_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "completions_own" ON public.recipe_completions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_level_unlocked(_user_id uuid, _level public.skill_level)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prev public.skill_level;
  total int;
  done int;
BEGIN
  IF _level = 'beginner' THEN
    RETURN true;
  ELSIF _level = 'expert' THEN
    prev := 'beginner';
  ELSE
    prev := 'expert';
  END IF;

  IF NOT public.is_level_unlocked(_user_id, prev) THEN
    RETURN false;
  END IF;

  SELECT count(*) INTO total FROM public.recipes r WHERE r.is_custom = false AND r.level = prev;
  SELECT count(*) INTO done FROM public.recipes r
    JOIN public.recipe_completions c ON c.recipe_id = r.id AND c.user_id = _user_id
    WHERE r.is_custom = false AND r.level = prev;

  RETURN total > 0 AND done >= total;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_recipe(_recipe_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r public.recipes;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO r FROM public.recipes WHERE id = _recipe_id;
  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Recipe not found';
  END IF;
  IF r.is_custom AND r.user_id <> uid THEN
    RAISE EXCEPTION 'Recipe not found';
  END IF;
  IF NOT r.is_custom AND NOT public.is_level_unlocked(uid, r.level) THEN
    RAISE EXCEPTION 'Level % is locked. Finish the previous level first.', r.level;
  END IF;

  INSERT INTO public.recipe_completions (user_id, recipe_id)
  VALUES (uid, _recipe_id)
  ON CONFLICT (user_id, recipe_id) DO NOTHING;

  RETURN json_build_object(
    'recipe_id', _recipe_id,
    'beginner_unlocked', true,
    'expert_unlocked', public.is_level_unlocked(uid, 'expert'),
    'pro_unlocked', public.is_level_unlocked(uid, 'pro')
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.complete_recipe(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_level_unlocked(uuid, public.skill_level) TO authenticated;

INSERT INTO public.recipes (name, level, difficulty, cook_minutes, image_url, tags, ingredients, steps, is_custom, user_id) VALUES
('Fluffy Scrambled Eggs','beginner','Easy',10,'/images/eggs.jpg',ARRAY['breakfast','eggs','quick'],ARRAY['3 eggs','1 tbsp butter','2 tbsp milk','Salt and pepper'],ARRAY['Whisk eggs with milk, salt and pepper.','Melt butter in a non-stick pan over low heat.','Pour in eggs and stir slowly with a spatula.','Remove from heat while still glossy and serve.'],false,NULL),
('Simple Tomato Pasta','beginner','Easy',25,'/images/pasta.jpg',ARRAY['pasta','vegetarian','dinner'],ARRAY['200g spaghetti','400g canned tomatoes','2 garlic cloves','2 tbsp olive oil','Fresh basil','Salt'],ARRAY['Boil salted water and cook pasta until al dente.','Gently fry sliced garlic in olive oil.','Add tomatoes and simmer 15 minutes.','Toss pasta in the sauce, finish with basil.'],false,NULL),
('Golden Grilled Cheese','beginner','Easy',12,'/images/grilledcheese.jpg',ARRAY['sandwich','cheese','lunch'],ARRAY['2 slices bread','60g cheddar','1 tbsp butter'],ARRAY['Butter the outside of both bread slices.','Layer cheese between the slices.','Toast in a pan on medium-low, 3-4 min per side.','Rest one minute, then cut and serve.'],false,NULL),
('Crisp Garden Salad','beginner','Easy',10,'/images/salad.jpg',ARRAY['salad','vegetarian','healthy'],ARRAY['1 head lettuce','1 cucumber','2 tomatoes','3 tbsp olive oil','1 tbsp lemon juice','Salt and pepper'],ARRAY['Wash and tear the lettuce.','Slice cucumber and tomatoes.','Whisk oil, lemon, salt and pepper.','Toss everything together just before serving.'],false,NULL),
('Weekend Pancakes','beginner','Easy',20,'/images/pancakes.jpg',ARRAY['breakfast','sweet','baking'],ARRAY['150g flour','1 egg','200ml milk','1 tsp baking powder','1 tbsp sugar','Butter for frying'],ARRAY['Mix dry ingredients in a bowl.','Whisk in egg and milk until smooth.','Cook ladles of batter in a buttered pan.','Flip when bubbles form; serve warm.'],false,NULL),
('Buttery Rice Pilaf','beginner','Easy',30,'/images/rice.jpg',ARRAY['rice','side','vegetarian'],ARRAY['200g long grain rice','400ml stock','1 onion','2 tbsp butter','Salt'],ARRAY['Soften diced onion in butter.','Add rice and toast for 2 minutes.','Pour in stock, cover and simmer 15 minutes.','Rest 5 minutes, then fluff with a fork.'],false,NULL),
('Chicken Stir-Fry','beginner','Easy',25,'/images/stirfry.jpg',ARRAY['chicken','asian','dinner'],ARRAY['300g chicken breast','1 bell pepper','1 carrot','2 tbsp soy sauce','1 tsp sesame oil','1 garlic clove'],ARRAY['Slice chicken and vegetables thinly.','Sear chicken in a hot pan until golden.','Add vegetables and garlic, stir-fry 3 minutes.','Add soy sauce and sesame oil, toss and serve.'],false,NULL),
('Creamy Tomato Soup','beginner','Easy',30,'/images/soup.jpg',ARRAY['soup','vegetarian','comfort'],ARRAY['700g tomatoes','1 onion','2 garlic cloves','500ml stock','100ml cream','Olive oil'],ARRAY['Soften onion and garlic in olive oil.','Add tomatoes and stock, simmer 20 minutes.','Blend until smooth.','Stir in cream, season and serve.'],false,NULL),
('Garlic Butter Shrimp','beginner','Easy',15,'/images/shrimp.jpg',ARRAY['seafood','quick','dinner'],ARRAY['300g shrimp','3 tbsp butter','3 garlic cloves','1 lemon','Parsley'],ARRAY['Pat shrimp dry and season.','Melt butter and gently cook garlic.','Add shrimp, cook 2 minutes per side.','Finish with lemon juice and parsley.'],false,NULL),
('Oven Roasted Vegetables','beginner','Easy',40,'/images/vegetables.jpg',ARRAY['vegetarian','side','healthy'],ARRAY['2 potatoes','2 carrots','1 zucchini','1 red onion','3 tbsp olive oil','Herbs, salt, pepper'],ARRAY['Heat oven to 200C.','Chop vegetables into even chunks.','Toss with oil, herbs, salt and pepper.','Roast 30-35 minutes, turning once.'],false,NULL),
('Mushroom Risotto','expert','Medium',45,'/images/risotto.jpg',ARRAY['rice','italian','vegetarian'],ARRAY['250g arborio rice','250g mushrooms','1l warm stock','1 onion','100ml white wine','50g parmesan','Butter'],ARRAY['Sauté mushrooms separately and set aside.','Soften onion, add rice and toast briefly.','Deglaze with wine, then add stock a ladle at a time.','Stir constantly for 18 minutes until creamy.','Fold in mushrooms, butter and parmesan.'],false,NULL),
('Herb Roast Chicken','expert','Medium',90,'/images/roastchicken.jpg',ARRAY['chicken','roast','sunday'],ARRAY['1 whole chicken','50g butter','Thyme and rosemary','1 lemon','2 garlic cloves','Salt and pepper'],ARRAY['Heat oven to 200C.','Rub chicken with herb butter, season well.','Stuff cavity with lemon and garlic.','Roast 75-85 minutes, basting twice.','Rest 15 minutes before carving.'],false,NULL),
('Slow Beef Ragu','expert','Medium',150,'/images/ragu.jpg',ARRAY['beef','italian','slow-cooked'],ARRAY['600g beef chuck','1 onion','1 carrot','2 celery sticks','400g tomatoes','200ml red wine','Stock'],ARRAY['Brown the beef in batches, then set aside.','Soften the chopped vegetables.','Deglaze with wine and reduce by half.','Return beef with tomatoes and stock.','Simmer covered for 2 hours, then shred.'],false,NULL),
('Pan-Seared Salmon','expert','Medium',25,'/images/salmon.jpg',ARRAY['seafood','healthy','dinner'],ARRAY['2 salmon fillets','1 tbsp oil','2 tbsp butter','1 lemon','Dill','Salt'],ARRAY['Dry the fillets and season the skin.','Place skin-side down in a hot pan.','Cook 5-6 minutes without moving them.','Flip for 90 seconds, baste with butter.','Finish with lemon and dill.'],false,NULL),
('Thai Green Curry','expert','Medium',40,'/images/curry.jpg',ARRAY['asian','spicy','chicken'],ARRAY['400ml coconut milk','3 tbsp green curry paste','400g chicken thigh','1 aubergine','Thai basil','Fish sauce','Lime'],ARRAY['Fry the curry paste in thick coconut cream.','Add chicken and coat well.','Pour in remaining coconut milk and vegetables.','Simmer 20 minutes until tender.','Season with fish sauce and lime, add basil.'],false,NULL),
('Rosemary Focaccia','expert','Medium',180,'/images/focaccia.jpg',ARRAY['bread','baking','vegetarian'],ARRAY['500g flour','350ml water','7g yeast','10g salt','Olive oil','Rosemary','Flaky salt'],ARRAY['Mix flour, water, yeast and salt into a wet dough.','Fold every 30 minutes for 2 hours.','Transfer to an oiled tray and dimple the dough.','Top with rosemary, oil and flaky salt.','Bake at 220C for 22-25 minutes.'],false,NULL),
('Handmade Gnocchi','expert','Medium',75,'/images/gnocchi.jpg',ARRAY['pasta','italian','vegetarian'],ARRAY['800g floury potatoes','200g flour','1 egg yolk','Salt','Butter and sage'],ARRAY['Bake potatoes until soft, then rice them warm.','Mix gently with flour, yolk and salt.','Roll into ropes and cut into pillows.','Boil until they float, about 2 minutes.','Toss in browned butter with sage.'],false,NULL),
('Beef Wellington','pro','Hard',150,'/images/wellington.jpg',ARRAY['beef','showstopper','pastry'],ARRAY['800g beef fillet','400g mushrooms','8 slices prosciutto','375g puff pastry','2 tbsp mustard','1 egg yolk'],ARRAY['Sear the seasoned fillet hard on all sides, then chill.','Cook a dry mushroom duxelles and cool it.','Layer prosciutto and duxelles on cling film.','Brush beef with mustard and roll tightly; chill 30 min.','Wrap in pastry, glaze, and bake at 200C for 35 minutes.','Rest 15 minutes before slicing.'],false,NULL),
('Duck Breast a l''Orange','pro','Hard',60,'/images/duck.jpg',ARRAY['duck','french','sauce'],ARRAY['2 duck breasts','2 oranges','50g sugar','2 tbsp vinegar','200ml stock','Butter'],ARRAY['Score the duck fat and season generously.','Render skin-side down in a cold pan for 8 minutes.','Flip for 3 minutes, then rest the meat.','Make a caramel with sugar and vinegar.','Add juice and stock, reduce, then whisk in butter.','Slice duck and nappe with the sauce.'],false,NULL),
('Laminated Croissants','pro','Hard',720,'/images/croissants.jpg',ARRAY['baking','pastry','breakfast'],ARRAY['500g bread flour','280ml milk','60g sugar','10g salt','10g yeast','280g butter block'],ARRAY['Make the détrempe dough and chill overnight.','Encase the butter block and seal the edges.','Give three letter folds, chilling 45 min between each.','Roll to 4mm, cut triangles and shape.','Proof 2 hours until jiggly, then glaze.','Bake at 200C for 18 minutes.'],false,NULL),
('Sourdough Boule','pro','Hard',1440,'/images/sourdough.jpg',ARRAY['bread','baking','fermentation'],ARRAY['450g bread flour','50g wholewheat flour','350g water','100g active starter','10g salt'],ARRAY['Autolyse flours and water for 1 hour.','Add starter and salt, then bulk ferment 4-5 hours with folds.','Preshape, rest 20 minutes, then shape tightly.','Cold proof in the fridge overnight.','Bake in a preheated Dutch oven at 250C, 20 min lid on.','Bake 20 more minutes uncovered until deep brown.'],false,NULL),
('Seafood Paella','pro','Hard',75,'/images/paella.jpg',ARRAY['seafood','spanish','rice'],ARRAY['300g bomba rice','1l fish stock','200g shrimp','300g mussels','1 onion','Saffron','Smoked paprika','Peas'],ARRAY['Build a sofrito of onion, paprika and tomato.','Toast the rice in the sofrito.','Add saffron stock and spread the rice evenly.','Simmer without stirring for 12 minutes.','Nestle in the seafood and cook 8 minutes more.','Rest 5 minutes to form the socarrat.'],false,NULL);