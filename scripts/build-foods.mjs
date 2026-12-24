// Run: USDA_KEY=yourkey node scripts/build-foods.mjs
import { writeFile, mkdir } from 'node:fs/promises';
const key = process.env.USDA_KEY;
if (!key) throw new Error('Set USDA_KEY');
const terms = `rice,pasta,bread,oats,quinoa,corn,noodles,tortilla,flour,couscous,chicken,beef,pork,lamb,turkey,egg,salmon,tuna,shrimp,cod,tofu,lentils,chickpeas,kidney beans,black beans,soybeans,peas,milk,yogurt,cheese,butter,cream,paneer,apple,banana,orange,mango,grapes,strawberries,watermelon,pineapple,papaya,avocado,dates,potato,sweet potato,tomato,onion,carrot,spinach,broccoli,cabbage,cauliflower,cucumber,pepper,mushroom,eggplant,okra,pumpkin,lettuce,almonds,peanuts,cashews,walnuts,sesame,coconut,olive oil,vegetable oil,sugar,honey,chocolate,biscuit,cake,pizza,soup,sauce,juice,coffee`.split(',');
const out = new Map();
for (const q of terms) {
 const r = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&dataType=Foundation,SR%20Legacy&pageSize=4&api_key=${key}`);
 if (!r.ok) throw new Error(`${q}: ${r.status}`);
 for (const f of (await r.json()).foods) {
  const v = (...ids) => ids.map(id => f.foodNutrients.find(n => n.nutrientNumber === id)?.value).find(x => x != null);
  const [kcal, protein, carbs, fat] = [v('208','958','957'), v('203'), v('205'), v('204')];
  const name = f.description.toLowerCase();
  if ([kcal, protein, carbs, fat].every(n => n >= 0)) out.set(name, { name, kcal, protein, carbs, fat, source: 'USDA' });
 }
}
await mkdir('static/data', { recursive: true });
await writeFile('static/data/foods.json', JSON.stringify([...out.values()]));
console.log(`${out.size} foods written`);