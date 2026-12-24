export type Macros = { kcal: number; protein: number; carbs: number; fat: number };
export type Item = Macros & { name: string; grams: number; source: Source };
export const SOURCES = ['Local','USDA','Open Food Facts','Custom','AI estimate'] as const;
export type Source = typeof SOURCES[number];
export type Food = Macros & { name: string; source: Source };
// per 100 g, approximate starter values: verify against USDA FoodData Central
export const FOODS: Record<string, Macros> = Object.fromEntries(([
 ['cooked rice',130,2.7,28,.3],['chicken breast',165,31,0,3.6],['egg',143,12.6,.7,9.5],['banana',89,1.1,23,.3],
 ['apple',52,.3,14,.2],['bread',265,9,49,3.2],['cooked pasta',158,5.8,31,.9],['milk',61,3.2,4.8,3.3],
 ['cooked lentils',116,9,20,.4],['oil',884,0,0,100]
] as [string,number,number,number,number][]).map(([n,kcal,protein,carbs,fat]) => [n,{kcal,protein,carbs,fat}]));
const BASE = { ...FOODS };
export function setLibrary(foods: Food[]) {
 for (const k of Object.keys(FOODS)) delete FOODS[k];
 Object.assign(FOODS, BASE, Object.fromEntries(foods.map(f => [f.name.toLowerCase(), f])));
}
export const scale = (m: Macros, g: number): Macros =>
 ({ kcal: m.kcal*g/100, protein: m.protein*g/100, carbs: m.carbs*g/100, fat: m.fat*g/100 });
export const total = (items: Macros[]): Macros => items.reduce<Macros>(
 (a,i) => ({ kcal:a.kcal+i.kcal, protein:a.protein+i.protein, carbs:a.carbs+i.carbs, fat:a.fat+i.fat }),
 { kcal:0, protein:0, carbs:0, fat:0 });
export function makeItem(name: string, grams: number, ai?: Macros): Item | null {
 const key = name.trim().toLowerCase();
 const local = Object.hasOwn(FOODS, key) ? FOODS[key] : undefined;
 const per = local ?? ai;
 return per && grams > 0 ? { name: key, grams, source: local ? (local as Partial<Food>).source ?? 'Local' : 'AI estimate', ...scale(per, grams) } : null;
}