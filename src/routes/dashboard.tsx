import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Lock, Unlock } from "lucide-react";

import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  computeProgress,
  fetchCompletedIds,
  fetchRecipes,
  LEVEL_BLURB,
  LEVEL_LABEL,
} from "@/lib/cooking";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your progress — Culinary Climb" },
      {
        name: "description",
        content: "See your current cooking level, completion percentage and which level unlocks next.",
      },
      { property: "og:title", content: "Your progress — Culinary Climb" },
      { property: "og:description", content: "Track your cooking level progress." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <DashboardPage />
    </RequireAuth>
  ),
});

function DashboardPage() {
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });
  const completedQuery = useQuery({ queryKey: ["completions"], queryFn: fetchCompletedIds });

  if (recipesQuery.isLoading || completedQuery.isLoading) {
    return <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Loading progress…</p>;
  }

  const recipes = recipesQuery.data ?? [];
  const progress = computeProgress(recipes, completedQuery.data ?? []);
  const current = progress.levels.find((l) => l.level === progress.currentLevel)!;
  const myRecipes = recipes.filter((r) => r.is_custom).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <header className="fade-up">
        <p className="text-sm text-muted-foreground">Current level</p>
        <h1 className="text-3xl font-semibold">{LEVEL_LABEL[current.level]}</h1>
        <p className="mt-1 text-muted-foreground">{LEVEL_BLURB[current.level]}</p>
      </header>

      <section className="fade-up rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-2xl font-semibold">
              {LEVEL_LABEL[current.level]} — {current.done}/{current.total} completed
            </p>
            <p className="text-muted-foreground">{current.percent}% of this level done</p>
          </div>
          <Button asChild>
            <Link to="/recipes" search={{ level: current.level, q: "" }}>
              Continue cooking
            </Link>
          </Button>
        </div>
        <Progress value={current.percent} className="mt-4 h-3" />
        <p className="mt-3 text-sm text-muted-foreground">
          {progress.nextLevel
            ? progress.nextUnlocked
              ? `${LEVEL_LABEL[progress.nextLevel]} is unlocked — jump in whenever you're ready.`
              : `Finish all ${current.total} ${LEVEL_LABEL[current.level]} recipes to unlock ${LEVEL_LABEL[progress.nextLevel]}.`
            : "You're on the final level. Finish it to complete the whole ladder."}
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {progress.levels.map((level) => (
          <div
            key={level.level}
            className={`card-lift rounded-2xl border border-border bg-card p-5 ${level.unlocked ? "" : "opacity-70"}`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{LEVEL_LABEL[level.level]}</h2>
              {level.unlocked ? (
                <span className="inline-flex items-center gap-1 text-xs text-accent">
                  <Unlock className="size-3.5" /> Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="size-3.5" /> Locked
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {level.done}/{level.total} completed — {level.percent}%
            </p>
            <Progress value={level.percent} className="mt-3 h-2" />
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-border bg-secondary/50 p-6">
        <h2 className="text-lg font-semibold">Your own recipes</h2>
        <p className="mt-1 text-muted-foreground">
          You've saved {myRecipes} custom {myRecipes === 1 ? "recipe" : "recipes"}.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link to="/my-recipes">Manage my recipes</Link>
          </Button>
          <Button asChild>
            <Link to="/recipes/new">Create a recipe</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}