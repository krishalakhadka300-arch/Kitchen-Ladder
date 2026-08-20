import { supabase } from "@/integrations/supabase/client";

export type Level = "beginner" | "expert" | "pro";

export const LEVELS: Level[] = ["beginner", "expert", "pro"];

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "Beginner",
  expert: "Expert",
  pro: "Pro",
};

export const LEVEL_BLURB: Record<Level, string> = {
  beginner: "Core techniques and everyday meals.",
  expert: "Slow cooking, sauces and real timing control.",
  pro: "Showstoppers, laminated dough and fine dining plates.",
};

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export type Recipe = {
  id: string;
  name: string;
  level: Level;
  difficulty: string;
  cook_minutes: number;
  image_url: string | null;
  tags: string[];
  ingredients: string[];
  steps: string[];
  is_custom: boolean;
  user_id: string | null;
  created_at: string;
};

export async function fetchRecipes(): Promise<Recipe[]> {
  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .order("is_custom", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Recipe[];
}

/** Uploads a photo to the user's own folder and returns a long-lived shareable link. */
export async function uploadRecipeImage(file: File, userId: string): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("recipe-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase.storage
    .from("recipe-images")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
  if (error) throw error;
  return data.signedUrl;
}

export async function fetchRecipe(id: string): Promise<Recipe | null> {
  const { data, error } = await supabase.from("recipes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as Recipe | null) ?? null;
}

export async function fetchCompletedIds(): Promise<string[]> {
  const { data, error } = await supabase.from("recipe_completions").select("recipe_id");
  if (error) throw error;
  return (data ?? []).map((row) => row.recipe_id);
}

export async function completeRecipe(recipeId: string) {
  const { error } = await supabase.rpc("complete_recipe", { _recipe_id: recipeId });
  if (error) throw error;
}

export async function uncompleteRecipe(recipeId: string) {
  const { error } = await supabase.from("recipe_completions").delete().eq("recipe_id", recipeId);
  if (error) throw error;
}

export type LevelProgress = {
  level: Level;
  total: number;
  done: number;
  percent: number;
  unlocked: boolean;
};

export type Progress = {
  levels: LevelProgress[];
  currentLevel: Level;
  nextLevel: Level | null;
  nextUnlocked: boolean;
};

/** Mirrors the database rules: a level unlocks only when the previous one is 100% done. */
export function computeProgress(recipes: Recipe[], completedIds: string[]): Progress {
  const done = new Set(completedIds);
  const course = recipes.filter((r) => !r.is_custom);

  const levels: LevelProgress[] = [];
  let previousComplete = true;

  for (const level of LEVELS) {
    const inLevel = course.filter((r) => r.level === level);
    const completed = inLevel.filter((r) => done.has(r.id)).length;
    const unlocked: boolean = level === "beginner" ? true : previousComplete;
    levels.push({
      level,
      total: inLevel.length,
      done: completed,
      percent: inLevel.length ? Math.round((completed / inLevel.length) * 100) : 0,
      unlocked,
    });
    previousComplete = unlocked && inLevel.length > 0 && completed >= inLevel.length;
  }

  const current = levels.find((l) => l.unlocked && l.done < l.total) ?? levels[levels.length - 1]!;
  const index = LEVELS.indexOf(current.level);
  const next = LEVELS[index + 1] ?? null;

  return {
    levels,
    currentLevel: current.level,
    nextLevel: next,
    nextUnlocked: next ? (levels.find((l) => l.level === next)?.unlocked ?? false) : false,
  };
}

export function matchesSearch(recipe: Recipe, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    recipe.name.toLowerCase().includes(q) ||
    recipe.tags.some((tag) => tag.toLowerCase().includes(q)) ||
    recipe.ingredients.some((item) => item.toLowerCase().includes(q))
  );
}