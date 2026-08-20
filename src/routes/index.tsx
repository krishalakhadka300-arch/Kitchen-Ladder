import { createFileRoute, Link } from "@tanstack/react-router";
import { ChefHat, Flame, Trophy } from "lucide-react";

import heroImage from "@/assets/hero.jpg";
import { Button } from "@/components/ui/button";
import { LEVELS, LEVEL_BLURB, LEVEL_LABEL } from "@/lib/cooking";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Culinary Climb" },
      {
        name: "description",
        content:
          "Start at Beginner, finish every recipe, and unlock Expert then Pro. Track progress and add your own recipes.",
      },
      { property: "og:title", content: "Culinary Climb" },
      {
        property: "og:description",
        content: "A guided cooking course with unlockable Beginner, Expert and Pro levels.",
      },
    ],
  }),
  component: Index,
});

const icons = [ChefHat, Flame, Trophy];

function Index() {
  const { user } = useAuth();

  return (
    <div className="bg-gradient-soft">
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
        <div className="fade-up space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground">
            Three levels. One kitchen.
          </span>
          <h1 className="text-4xl leading-tight font-semibold md:text-5xl">
            Learn to cook, one unlocked level at a time.
          </h1>
          <p className="max-w-prose text-lg text-muted-foreground">
            Everyone starts at Beginner. Cook every recipe in your level to unlock the next one —
            Expert, then Pro. Your progress is saved to your account.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to={user ? "/dashboard" : "/register"}>
                {user ? "Go to dashboard" : "Start cooking"}
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/recipes">Browse recipes</Link>
            </Button>
          </div>
        </div>
        <div className="fade-up overflow-hidden rounded-3xl border border-border shadow-lift">
          <img
            src={heroImage}
            alt="A warm home kitchen counter with fresh vegetables, herbs and a chef's knife"
            width={1536}
            height={1024}
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <h2 className="text-2xl font-semibold">How the ladder works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {LEVELS.map((level, index) => {
            const Icon = icons[index]!;
            return (
              <div
                key={level}
                className="card-lift rounded-2xl border border-border bg-card p-6"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-gradient-warm text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-xl font-semibold">
                  {index + 1}. {LEVEL_LABEL[level]}
                </h3>
                <p className="mt-2 text-muted-foreground">{LEVEL_BLURB[level]}</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {level === "beginner"
                    ? "Unlocked by default."
                    : "Unlocks at 100% of the previous level."}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
