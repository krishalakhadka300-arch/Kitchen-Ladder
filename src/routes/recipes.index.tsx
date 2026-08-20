import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";

import { RecipeCard } from "@/components/RecipeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import {
  computeProgress,
  fetchCompletedIds,
  fetchRecipes,
  LEVELS,
  LEVEL_LABEL,
  matchesSearch,
  type Level,
} from "@/lib/cooking";

type SearchParams = { level?: Level | "all"; q?: string };

export const Route = createFileRoute("/recipes/")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    level: (["all", ...LEVELS] as string[]).includes(String(search["level"]))
      ? (search["level"] as Level | "all")
      : "all",
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () => ({
    meta: [
      { title: "All recipes — Culinary Climb" },
      {
        name: "description",
        content: "Browse Beginner, Expert and Pro recipes. Search by name, ingredient or tag.",
      },
      { property: "og:title", content: "All recipes — Culinary Climb" },
      { property: "og:description", content: "Browse the full cooking course recipe library." },
    ],
  }),
  component: RecipesPage,
});

function RecipesPage() {
  const { level = "all", q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();

  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });
  const completedQuery = useQuery({
    queryKey: ["completions"],
    queryFn: fetchCompletedIds,
    enabled: Boolean(user),
  });

  const recipes = recipesQuery.data ?? [];
  const completed = new Set(completedQuery.data ?? []);
  const progress = computeProgress(recipes, completedQuery.data ?? []);

  const visible = recipes.filter(
    (recipe) =>
      (level === "all" || (!recipe.is_custom && recipe.level === level)) && matchesSearch(recipe, q),
  );

  function setSearch(next: SearchParams) {
    void navigate({ search: (prev) => ({ ...prev, ...next }) });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Recipes</h1>
          <p className="mt-1 text-muted-foreground">
            Search by name, ingredient or tag — then cook your way up the ladder.
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link to="/recipes/new">New recipe</Link>
          </Button>
        )}
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setSearch({ q: e.target.value })}
            placeholder="Search chicken, basil, quick…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", ...LEVELS] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              variant={level === option ? "default" : "outline"}
              onClick={() => setSearch({ level: option })}
            >
              {option === "all" ? "All" : LEVEL_LABEL[option]}
            </Button>
          ))}
        </div>
      </div>

      {recipesQuery.isLoading ? (
        <p className="py-16 text-muted-foreground">Loading recipes…</p>
      ) : visible.length === 0 ? (
        <p className="py-16 text-muted-foreground">No recipes match that search.</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              completed={completed.has(recipe.id)}
              locked={
                !recipe.is_custom &&
                Boolean(user) &&
                !(progress.levels.find((l) => l.level === recipe.level)?.unlocked ?? true)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}