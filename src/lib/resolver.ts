import type { Food } from './nutrition';
async function get(url: string) {
 const r = await fetch(url);
 if (!r.ok) throw new Error(`Food lookup failed (${r.status})`);
 return r.json();
}
export async function searchOFF(q: string): Promise<Food[]> {
 const d = await get(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8`);
 return d.products.flatMap((p: any) => {
  const x = p.nutriments ?? {}, v = [x['energy-kcal_100g'], x.proteins_100g, x.carbohydrates_100g, x.fat_100g].map(Number);
  return p.product_name && v.every(n => n >= 0)
   ? [{ name: p.product_name.toLowerCase(), kcal: v[0], protein: v[1], carbs: v[2], fat: v[3], source: 'Open Food Facts' as const }] : [];
 });
}
export async function searchUSDA(q: string, key: string): Promise<Food[]> {
 const d = await get(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&dataType=Foundation,SR%20Legacy&pageSize=8&api_key=${key || 'DEMO_KEY'}`);
 return d.foods.flatMap((f: any) => {
  const v = (...ids: string[]) => ids.map(id => f.foodNutrients.find((n: any) => n.nutrientNumber === id)?.value).find(x => x != null);
  const [kcal, protein, carbs, fat] = [v('208','958','957'), v('203'), v('205'), v('204')];
  return [kcal, protein, carbs, fat].every(n => n >= 0)
   ? [{ name: f.description.toLowerCase(), kcal, protein, carbs, fat, source: 'USDA' as const }] : [];
 });
}