import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RecipeCard } from "@/components/RecipeCard";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { fetchRecipes } from "@/lib/cooking";

export const Route = createFileRoute("/my-recipes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "My recipes — Culinary Climb" },
      { name: "description", content: "Create, edit and delete your own custom cooking recipes." },
      { property: "og:title", content: "My recipes — Culinary Climb" },
      { property: "og:description", content: "Your personal recipe collection." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <MyRecipesPage />
    </RequireAuth>
  ),
});

function MyRecipesPage() {
  const queryClient = useQueryClient();
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });
  const mine = (recipesQuery.data ?? []).filter((r) => r.is_custom);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("recipes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Recipe deleted");
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">My recipes</h1>
          <p className="mt-1 text-muted-foreground">Only you can see, edit and delete these.</p>
        </div>
        <Button asChild>
          <Link to="/recipes/new">New recipe</Link>
        </Button>
      </header>

      {recipesQuery.isLoading ? (
        <p className="py-16 text-muted-foreground">Loading…</p>
      ) : mine.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">You haven't created any recipes yet.</p>
          <Button className="mt-4" asChild>
            <Link to="/recipes/new">Create your first recipe</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {mine.map((recipe) => (
            <div key={recipe.id} className="space-y-2">
              <RecipeCard recipe={recipe} />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" asChild className="flex-1">
                  <Link to="/recipes/$id/edit" params={{ id: recipe.id }}>
                    Edit
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1"
                  onClick={() => {
                    if (confirm(`Delete "${recipe.name}"?`)) remove.mutate(recipe.id);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}