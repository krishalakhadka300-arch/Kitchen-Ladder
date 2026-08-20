import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Clock, Lock, Utensils } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth";
import {
  completeRecipe,
  computeProgress,
  fetchCompletedIds,
  fetchRecipe,
  fetchRecipes,
  LEVEL_LABEL,
  uncompleteRecipe,
} from "@/lib/cooking";

export const Route = createFileRoute("/recipes/$id/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Recipe — Culinary Climb" },
      {
        name: "description",
        content: "Ingredients, step-by-step instructions and cooking time for this recipe.",
      },
      { property: "og:title", content: "Recipe — Culinary Climb" },
      { property: "og:description", content: "Cook along with ingredients and steps." },
    ],
  }),
  component: RecipeDetailPage,
});

function RecipeDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [checked, setChecked] = useState<Set<number>>(new Set());

  const recipeQuery = useQuery({ queryKey: ["recipe", id], queryFn: () => fetchRecipe(id) });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });
  const completedQuery = useQuery({
    queryKey: ["completions"],
    queryFn: fetchCompletedIds,
    enabled: Boolean(user),
  });

  const toggleComplete = useMutation({
    mutationFn: async (done: boolean) => {
      if (done) await uncompleteRecipe(id);
      else await completeRecipe(id);
      return !done;
    },
    onSuccess: (nowDone) => {
      toast.success(nowDone ? "Marked as completed!" : "Marked as not completed");
      void queryClient.invalidateQueries({ queryKey: ["completions"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (recipeQuery.isLoading) {
    return <p className="mx-auto max-w-4xl px-4 py-16 text-muted-foreground">Loading recipe…</p>;
  }

  const recipe = recipeQuery.data;
  if (!recipe) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <h1 className="text-2xl font-semibold">Recipe not found</h1>
        <Button className="mt-4" asChild>
          <Link to="/recipes">Back to recipes</Link>
        </Button>
      </div>
    );
  }

  const completedIds = completedQuery.data ?? [];
  const isCompleted = completedIds.includes(recipe.id);
  const progress = computeProgress(recipesQuery.data ?? [], completedIds);
  const levelUnlocked =
    recipe.is_custom ||
    (progress.levels.find((l) => l.level === recipe.level)?.unlocked ?? true);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12">
      <div className="fade-up overflow-hidden rounded-3xl border border-border shadow-card">
        {recipe.image_url && (
          <img
            src={recipe.image_url}
            alt={recipe.name}
            className="aspect-[2/1] w-full object-cover"
          />
        )}
      </div>

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{LEVEL_LABEL[recipe.level]}</Badge>
            <Badge variant="outline">{recipe.difficulty}</Badge>
            {recipe.is_custom && <Badge>My recipe</Badge>}
          </div>
          <h1 className="mt-3 text-3xl font-semibold">{recipe.name}</h1>
          <p className="mt-2 inline-flex items-center gap-2 text-muted-foreground">
            <Clock className="size-4" /> {recipe.cook_minutes} minutes
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2">
          {!user ? (
            <Button asChild>
              <Link to="/login">Log in to track progress</Link>
            </Button>
          ) : !levelUnlocked ? (
            <Button disabled variant="outline">
              <Lock className="size-4" /> {LEVEL_LABEL[recipe.level]} locked
            </Button>
          ) : (
            <Button
              variant={isCompleted ? "outline" : "default"}
              disabled={toggleComplete.isPending}
              onClick={() => toggleComplete.mutate(isCompleted)}
            >
              {isCompleted ? (
                <>
                  <Check className="size-4" /> Completed
                </>
              ) : (
                "Mark as completed"
              )}
            </Button>
          )}
          {recipe.is_custom && (
            <Button variant="outline" asChild>
              <Link to="/recipes/$id/edit" params={{ id: recipe.id }}>
                Edit recipe
              </Link>
            </Button>
          )}
        </div>
      </header>

      {user && !levelUnlocked && (
        <p className="mt-4 rounded-xl border border-border bg-secondary/60 p-4 text-sm">
          This recipe belongs to the {LEVEL_LABEL[recipe.level]} level. Finish every recipe in the
          previous level to unlock it — the server enforces this too.
        </p>
      )}

      {recipe.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {recipe.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-10 grid gap-8 md:grid-cols-[320px_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
            <Utensils className="size-4" /> Ingredients
          </h2>
          <ul className="mt-4 space-y-3">
            {recipe.ingredients.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-3">
                <Checkbox
                  id={`ing-${index}`}
                  checked={checked.has(index)}
                  onCheckedChange={(value) =>
                    setChecked((prev) => {
                      const next = new Set(prev);
                      if (value) next.add(index);
                      else next.delete(index);
                      return next;
                    })
                  }
                />
                <label
                  htmlFor={`ing-${index}`}
                  className={`text-sm leading-snug ${checked.has(index) ? "text-muted-foreground line-through" : ""}`}
                >
                  {item}
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Instructions</h2>
          <ol className="mt-4 space-y-4">
            {recipe.steps.map((step, index) => (
              <li key={`${step}-${index}`} className="flex gap-4">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-warm text-sm font-semibold text-primary-foreground">
                  {index + 1}
                </span>
                <p className="pt-1.5 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}