import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RecipeForm, type RecipeFormValues } from "@/components/RecipeForm";
import { RequireAuth } from "@/components/RequireAuth";
import { supabase } from "@/integrations/supabase/client";
import { fetchRecipe } from "@/lib/cooking";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/recipes/$id/edit")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Edit recipe — Culinary Climb" },
      { name: "description", content: "Update your custom recipe's ingredients, steps and details." },
      { property: "og:title", content: "Edit recipe — Culinary Climb" },
      { property: "og:description", content: "Update one of your own recipes." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <EditRecipePage />
    </RequireAuth>
  ),
});

function EditRecipePage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const recipeQuery = useQuery({ queryKey: ["recipe", id], queryFn: () => fetchRecipe(id) });

  const update = useMutation({
    mutationFn: async (values: RecipeFormValues) => {
      const { error } = await supabase.from("recipes").update(values).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Recipe updated");
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
      void queryClient.invalidateQueries({ queryKey: ["recipe", id] });
      void navigate({ to: "/recipes/$id", params: { id } });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (recipeQuery.isLoading) {
    return <p className="mx-auto max-w-2xl px-4 py-16 text-muted-foreground">Loading…</p>;
  }

  const recipe = recipeQuery.data;
  if (!recipe || !recipe.is_custom || recipe.user_id !== user?.id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-2xl font-semibold">Not available</h1>
        <p className="mt-2 text-muted-foreground">
          You can only edit recipes that you created yourself.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold">Edit recipe</h1>
      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-card">
        <RecipeForm
          recipe={recipe}
          submitLabel="Save changes"
          busy={update.isPending}
          onSubmit={(values) => update.mutate(values)}
        />
      </div>
    </div>
  );
}