'use client';

import { useState, useEffect } from 'react';

interface ParsedRecipe {
  title: string;
  description?: string;
  image?: string;
  prepTime?: string;
  cookTime?: string;
  totalTime?: string;
  servings?: string;
  ingredients: string[];
  instructions: string[];
  source: string;
}

interface SavedRecipe extends ParsedRecipe {
  savedAt: number;
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<ParsedRecipe | null>(null);
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(new Set());

  // Load saved recipes from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recipestrip-saved');
    if (saved) {
      try {
        setSavedRecipes(JSON.parse(saved));
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setRecipe(null);
    setCheckedIngredients(new Set());

    try {
      const response = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to parse recipe');
      }

      setRecipe(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const saveRecipe = () => {
    if (!recipe) return;
    
    const newSaved: SavedRecipe = { ...recipe, savedAt: Date.now() };
    const updated = [newSaved, ...savedRecipes.filter(r => r.source !== recipe.source)];
    setSavedRecipes(updated);
    localStorage.setItem('recipestrip-saved', JSON.stringify(updated));
  };

  const deleteRecipe = (source: string) => {
    const updated = savedRecipes.filter(r => r.source !== source);
    setSavedRecipes(updated);
    localStorage.setItem('recipestrip-saved', JSON.stringify(updated));
  };

  const loadSavedRecipe = (saved: SavedRecipe) => {
    setRecipe(saved);
    setShowSaved(false);
    setCheckedIngredients(new Set());
  };

  const toggleIngredient = (index: number) => {
    const newChecked = new Set(checkedIngredients);
    if (newChecked.has(index)) {
      newChecked.delete(index);
    } else {
      newChecked.add(index);
    }
    setCheckedIngredients(newChecked);
  };

  const printRecipe = () => {
    window.print();
  };

  const isSaved = recipe && savedRecipes.some(r => r.source === recipe.source);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white print:hidden">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                RecipeStrip
              </h1>
              <p className="text-stone-500 text-sm mt-1">
                Strip the garbage. Keep the recipe.
              </p>
            </div>
            {savedRecipes.length > 0 && (
              <button
                onClick={() => setShowSaved(!showSaved)}
                className="text-sm px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 transition-colors"
              >
                📚 Saved ({savedRecipes.length})
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Saved Recipes Dropdown */}
        {showSaved && savedRecipes.length > 0 && (
          <div className="mb-8 p-4 bg-white rounded-xl border border-stone-200 print:hidden">
            <h2 className="font-semibold mb-3">Saved Recipes</h2>
            <ul className="space-y-2">
              {savedRecipes.map((saved) => (
                <li key={saved.source} className="flex items-center justify-between">
                  <button
                    onClick={() => loadSavedRecipe(saved)}
                    className="text-left hover:text-amber-700 transition-colors truncate flex-1 mr-2"
                  >
                    {saved.title}
                  </button>
                  <button
                    onClick={() => deleteRecipe(saved.source)}
                    className="text-stone-400 hover:text-red-500 transition-colors text-sm"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* URL Input */}
        <form onSubmit={handleSubmit} className="mb-8 print:hidden">
          <div className="flex gap-2">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste recipe URL here..."
              className="flex-1 px-4 py-3 rounded-xl border border-stone-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none transition-all bg-white"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-stone-300 text-white font-medium rounded-xl transition-colors"
            >
              {loading ? '...' : 'Strip'}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 print:hidden">
            {error}
          </div>
        )}

        {/* Recipe Display */}
        {recipe && (
          <article className="bg-white rounded-xl border border-stone-200 overflow-hidden print:border-none print:shadow-none">
            {/* Recipe Header */}
            <div className="p-6 border-b border-stone-100 print:border-b-2 print:border-stone-300">
              <h2 className="text-2xl font-bold mb-2">{recipe.title}</h2>
              
              {/* Time & Servings */}
              <div className="flex flex-wrap gap-4 text-sm text-stone-600 mt-3">
                {recipe.prepTime && (
                  <span>🔪 Prep: {recipe.prepTime}</span>
                )}
                {recipe.cookTime && (
                  <span>🍳 Cook: {recipe.cookTime}</span>
                )}
                {recipe.totalTime && (
                  <span>⏱️ Total: {recipe.totalTime}</span>
                )}
                {recipe.servings && (
                  <span>🍽️ Serves: {recipe.servings}</span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4 print:hidden">
                <button
                  onClick={saveRecipe}
                  className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${
                    isSaved 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-stone-100 hover:bg-stone-200'
                  }`}
                >
                  {isSaved ? '✓ Saved' : '💾 Save'}
                </button>
                <button
                  onClick={printRecipe}
                  className="text-sm px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 transition-colors"
                >
                  🖨️ Print
                </button>
                <a
                  href={recipe.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 transition-colors"
                >
                  🔗 Source
                </a>
              </div>
            </div>

            {/* Ingredients */}
            <div className="p-6 border-b border-stone-100 print:border-b-2 print:border-stone-300">
              <h3 className="font-bold text-lg mb-4">Ingredients</h3>
              <ul className="space-y-2">
                {recipe.ingredients.map((ingredient, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checkedIngredients.has(i)}
                      onChange={() => toggleIngredient(i)}
                      className="mt-1 w-4 h-4 accent-amber-500 print:hidden"
                    />
                    <span className="print:before:content-['•'] print:before:mr-2">
                      <span className={checkedIngredients.has(i) ? 'line-through text-stone-400' : ''}>
                        {ingredient}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructions */}
            <div className="p-6">
              <h3 className="font-bold text-lg mb-4">Instructions</h3>
              <ol className="space-y-4">
                {recipe.instructions.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="font-bold text-amber-600 min-w-[1.5rem]">
                      {i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Source Footer */}
            <div className="px-6 py-4 bg-stone-50 text-sm text-stone-500 print:bg-transparent print:border-t print:border-stone-200">
              Source: {new URL(recipe.source).hostname}
            </div>
          </article>
        )}

        {/* Empty State */}
        {!recipe && !loading && !error && (
          <div className="text-center py-16 text-stone-400 print:hidden">
            <div className="text-6xl mb-4">🥄</div>
            <p className="text-lg">Paste any recipe URL above</p>
            <p className="text-sm mt-2">No ads. No life stories. Just the recipe.</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16 text-stone-400 print:hidden">
            <div className="text-6xl mb-4 animate-bounce">🍳</div>
            <p className="text-lg">Stripping the garbage...</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-400 print:hidden">
        <p>
          RecipeStrip — No account. No tracking. Just recipes.
        </p>
        <p className="mt-1">
          Saved recipes stay in your browser (localStorage).
        </p>
      </footer>
    </div>
  );
}
