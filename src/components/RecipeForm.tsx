import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DIFFICULTIES,
  LEVELS,
  LEVEL_LABEL,
  uploadRecipeImage,
  type Level,
  type Recipe,
} from "@/lib/cooking";
import { useAuth } from "@/lib/auth";

export type RecipeFormValues = {
  name: string;
  level: Level;
  difficulty: string;
  cook_minutes: number;
  image_url: string | null;
  tags: string[];
  ingredients: string[];
  steps: string[];
};

const toLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export function RecipeForm({
  recipe,
  submitLabel,
  busy,
  onSubmit,
}: {
  recipe?: Recipe;
  submitLabel: string;
  busy: boolean;
  onSubmit: (values: RecipeFormValues) => void;
}) {
  const [name, setName] = useState(recipe?.name ?? "");
  const [level, setLevel] = useState<Level>(recipe?.level ?? "beginner");
  const [difficulty, setDifficulty] = useState(recipe?.difficulty ?? "Easy");
  const [minutes, setMinutes] = useState(String(recipe?.cook_minutes ?? 30));
  const [imageUrl, setImageUrl] = useState(recipe?.image_url ?? "");
  const [tags, setTags] = useState((recipe?.tags ?? []).join(", "));
  const [ingredients, setIngredients] = useState((recipe?.ingredients ?? []).join("\n"));
  const [steps, setSteps] = useState((recipe?.steps ?? []).join("\n"));
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  async function handleFile(file: File | undefined) {
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadRecipeImage(file, user.id);
      setImageUrl(url);
      toast.success("Photo uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onSubmit({
      name: name.trim(),
      level,
      difficulty,
      cook_minutes: Math.max(1, Number(minutes) || 1),
      image_url: imageUrl.trim() || null,
      tags: tags
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
      ingredients: toLines(ingredients),
      steps: toLines(steps),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="name">Recipe name</Label>
        <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Level</Label>
          <Select value={level} onValueChange={(value) => setLevel(value as Level)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVELS.map((option) => (
                <SelectItem key={option} value={option}>
                  {LEVEL_LABEL[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Difficulty</Label>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIFFICULTIES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="minutes">Cooking time (min)</Label>
          <Input
            id="minutes"
            type="number"
            min={1}
            required
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-3">
        <Label>Recipe photo (optional)</Label>
        {imageUrl ? (
          <div className="relative overflow-hidden rounded-xl border border-border">
            <img src={imageUrl} alt="Recipe preview" className="h-48 w-full object-cover" />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="absolute right-2 top-2"
              onClick={() => setImageUrl("")}
              aria-label="Remove photo"
            >
              <X className="size-4" />
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <ImagePlus className="size-5" />
            )}
            {uploading ? "Uploading…" : "Upload a photo from your device (max 5 MB)"}
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <Input
          id="image"
          placeholder="…or paste an image URL"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Tags (comma separated)</Label>
        <Input
          id="tags"
          placeholder="dinner, vegetarian, quick"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ingredients">Ingredients (one per line)</Label>
        <Textarea
          id="ingredients"
          rows={6}
          required
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="steps">Steps (one per line)</Label>
        <Textarea
          id="steps"
          rows={7}
          required
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
        />
      </div>

      <Button type="submit" disabled={busy || uploading}>
        {busy ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}