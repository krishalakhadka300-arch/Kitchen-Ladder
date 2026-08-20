import { Link } from "@tanstack/react-router";
import { Clock, Lock, Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { LEVEL_LABEL, type Recipe } from "@/lib/cooking";

type Props = {
  recipe: Recipe;
  completed?: boolean;
  locked?: boolean;
};

export function RecipeCard({ recipe, completed = false, locked = false }: Props) {
  return (
    <Link
      to="/recipes/$id"
      params={{ id: recipe.id }}
      className="group card-lift block overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="relative aspect-[3/2] overflow-hidden bg-muted">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            No photo
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge variant="secondary">{LEVEL_LABEL[recipe.level]}</Badge>
          {recipe.is_custom && <Badge variant="outline">Mine</Badge>}
        </div>
        {completed && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
            <Check className="size-3" /> Done
          </span>
        )}
        {locked && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-foreground/80 px-2.5 py-1 text-xs font-medium text-background">
            <Lock className="size-3" /> Locked
          </span>
        )}
      </div>
      <div className="space-y-3 p-4">
        <h3 className="text-lg leading-snug font-semibold">{recipe.name}</h3>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>{recipe.difficulty}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" /> {recipe.cook_minutes} min
          </span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {recipe.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}