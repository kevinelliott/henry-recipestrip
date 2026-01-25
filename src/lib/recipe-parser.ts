import * as cheerio from 'cheerio';

export interface ParsedRecipe {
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

export async function parseRecipeFromUrl(url: string): Promise<ParsedRecipe> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch recipe: ${response.status}`);
  }

  const html = await response.text();
  return parseRecipeFromHtml(html, url);
}

export function parseRecipeFromHtml(html: string, sourceUrl: string): ParsedRecipe {
  const $ = cheerio.load(html);
  
  // Try to find JSON-LD structured data first (most reliable)
  let recipe = parseJsonLd($);
  
  if (!recipe) {
    // Fall back to microdata
    recipe = parseMicrodata($);
  }
  
  if (!recipe) {
    // Fall back to heuristics
    recipe = parseHeuristics($);
  }

  if (!recipe) {
    throw new Error('Could not extract recipe from this page');
  }

  return {
    ...recipe,
    source: sourceUrl,
  };
}

function parseJsonLd($: cheerio.CheerioAPI): Omit<ParsedRecipe, 'source'> | null {
  const scripts = $('script[type="application/ld+json"]');
  
  for (let i = 0; i < scripts.length; i++) {
    try {
      const content = $(scripts[i]).html();
      if (!content) continue;
      
      const data = JSON.parse(content);
      const recipes = findRecipeInLd(data);
      
      if (recipes.length > 0) {
        const r = recipes[0];
        return {
          title: r.name || 'Untitled Recipe',
          description: r.description,
          image: getImageUrl(r.image),
          prepTime: formatDuration(r.prepTime),
          cookTime: formatDuration(r.cookTime),
          totalTime: formatDuration(r.totalTime),
          servings: r.recipeYield?.toString(),
          ingredients: normalizeIngredients(r.recipeIngredient || []),
          instructions: normalizeInstructions(r.recipeInstructions || []),
        };
      }
    } catch {
      // Continue to next script
    }
  }
  
  return null;
}

interface RecipeLdData {
  name?: string;
  description?: string;
  image?: unknown;
  prepTime?: string;
  cookTime?: string;
  totalTime?: string;
  recipeYield?: string | number;
  recipeIngredient?: unknown[];
  recipeInstructions?: unknown[];
}

function findRecipeInLd(data: unknown): RecipeLdData[] {
  const recipes: RecipeLdData[] = [];
  
  if (Array.isArray(data)) {
    for (const item of data) {
      recipes.push(...findRecipeInLd(item));
    }
  } else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (obj['@type'] === 'Recipe' || (Array.isArray(obj['@type']) && obj['@type'].includes('Recipe'))) {
      recipes.push(obj as RecipeLdData);
    }
    if (obj['@graph'] && Array.isArray(obj['@graph'])) {
      for (const item of obj['@graph']) {
        recipes.push(...findRecipeInLd(item));
      }
    }
  }
  
  return recipes;
}

function parseMicrodata($: cheerio.CheerioAPI): Omit<ParsedRecipe, 'source'> | null {
  const recipeEl = $('[itemtype*="Recipe"]').first();
  if (!recipeEl.length) return null;

  const title = recipeEl.find('[itemprop="name"]').first().text().trim() ||
                $('h1').first().text().trim();
  
  const ingredients: string[] = [];
  recipeEl.find('[itemprop="recipeIngredient"], [itemprop="ingredients"]').each((_, el) => {
    const text = $(el).text().trim();
    if (text) ingredients.push(text);
  });

  const instructions: string[] = [];
  recipeEl.find('[itemprop="recipeInstructions"]').each((_, el) => {
    const text = $(el).text().trim();
    if (text) instructions.push(text);
  });

  if (ingredients.length === 0 && instructions.length === 0) {
    return null;
  }

  return {
    title: title || 'Untitled Recipe',
    description: recipeEl.find('[itemprop="description"]').first().text().trim(),
    prepTime: recipeEl.find('[itemprop="prepTime"]').first().attr('content') || 
              recipeEl.find('[itemprop="prepTime"]').first().text().trim(),
    cookTime: recipeEl.find('[itemprop="cookTime"]').first().attr('content') ||
              recipeEl.find('[itemprop="cookTime"]').first().text().trim(),
    totalTime: recipeEl.find('[itemprop="totalTime"]').first().attr('content') ||
               recipeEl.find('[itemprop="totalTime"]').first().text().trim(),
    servings: recipeEl.find('[itemprop="recipeYield"]').first().text().trim(),
    ingredients,
    instructions,
  };
}

function parseHeuristics($: cheerio.CheerioAPI): Omit<ParsedRecipe, 'source'> | null {
  // Find title
  const title = $('h1').first().text().trim() || 
                $('title').text().split('|')[0].split('-')[0].trim();

  // Look for ingredient lists
  const ingredients: string[] = [];
  const ingredientSelectors = [
    '.ingredients li',
    '.ingredient-list li',
    '[class*="ingredient"] li',
    '.recipe-ingredients li',
  ];
  
  for (const selector of ingredientSelectors) {
    $(selector).each((_, el) => {
      const text = $(el).text().trim();
      if (text && text.length < 200) {
        ingredients.push(text);
      }
    });
    if (ingredients.length > 0) break;
  }

  // Look for instructions
  const instructions: string[] = [];
  const instructionSelectors = [
    '.instructions li',
    '.directions li',
    '.recipe-directions li',
    '[class*="instruction"] li',
    '.steps li',
  ];
  
  for (const selector of instructionSelectors) {
    $(selector).each((_, el) => {
      const text = $(el).text().trim();
      if (text && text.length < 1000) {
        instructions.push(text);
      }
    });
    if (instructions.length > 0) break;
  }

  if (ingredients.length === 0 && instructions.length === 0) {
    return null;
  }

  return {
    title: title || 'Untitled Recipe',
    ingredients,
    instructions,
  };
}

function getImageUrl(image: unknown): string | undefined {
  if (typeof image === 'string') return image;
  if (Array.isArray(image) && image.length > 0) {
    return getImageUrl(image[0]);
  }
  if (image && typeof image === 'object') {
    const obj = image as Record<string, unknown>;
    return obj.url as string | undefined;
  }
  return undefined;
}

function formatDuration(duration: unknown): string | undefined {
  if (typeof duration !== 'string') return undefined;
  
  // Parse ISO 8601 duration (PT1H30M)
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (match) {
    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    }
  }
  
  return duration;
}

function normalizeIngredients(ingredients: unknown[]): string[] {
  return ingredients
    .map((i) => {
      if (typeof i === 'string') return i.trim();
      return '';
    })
    .filter(Boolean);
}

function normalizeInstructions(instructions: unknown[]): string[] {
  const result: string[] = [];
  
  for (const instruction of instructions) {
    if (typeof instruction === 'string') {
      result.push(instruction.trim());
    } else if (instruction && typeof instruction === 'object') {
      const obj = instruction as Record<string, unknown>;
      if (obj.text) {
        result.push(String(obj.text).trim());
      } else if (obj.itemListElement && Array.isArray(obj.itemListElement)) {
        for (const item of obj.itemListElement) {
          if (typeof item === 'object' && item && (item as Record<string, unknown>).text) {
            result.push(String((item as Record<string, unknown>).text).trim());
          }
        }
      }
    }
  }
  
  return result.filter(Boolean);
}
