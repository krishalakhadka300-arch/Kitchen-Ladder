import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RecipeForm, type RecipeFormValues } from "@/components/RecipeForm";
import { RequireAuth } from "@/components/RequireAuth";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/recipes/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Create a recipe — Culinary Climb" },
      { name: "description", content: "Add your own recipe with ingredients, steps and tags." },
      { property: "og:title", content: "Create a recipe — Culinary Climb" },
      { property: "og:description", content: "Add your own recipe to your collection." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <NewRecipePage />
    </RequireAuth>
  ),
});

function NewRecipePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: async (values: RecipeFormValues) => {
      const { data, error } = await supabase
        .from("recipes")
        .insert({ ...values, is_custom: true, user_id: user!.id })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      toast.success("Recipe created");
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
      void navigate({ to: "/recipes/$id", params: { id } });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold">Create a recipe</h1>
      <p className="mt-1 text-muted-foreground">Only you can see and edit your own recipes.</p>
      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-card">
        <RecipeForm
          submitLabel="Create recipe"
          busy={create.isPending}
          onSubmit={(values) => create.mutate(values)}
        />
      </div>
    </div>
  );
}