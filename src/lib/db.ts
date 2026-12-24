import Dexie, { type Table } from 'dexie';
import { z } from 'zod';
import { SOURCES, type Food, type Item } from './nutrition';
export type Meal = { id?: number; date: string; items: Item[]; photo?: string };
export const db = new Dexie('nutrivision') as Dexie & { meals: Table<Meal, number>; foods: Table<Food, string> };
db.version(1).stores({ meals: '++id,date' });
db.version(2).stores({ meals: '++id,date', foods: '&name' });
export const today = () => new Date().toLocaleDateString('en-CA');
const n = z.number().nonnegative();
const Backup = z.object({ version: z.literal(1), meals: z.array(z.object({ date: z.string(), photo: z.string().startsWith('data:image/').optional(), items: z.array(z.object(
 { name: z.string(), grams: n, kcal: n, protein: n, carbs: n, fat: n, source: z.enum(SOURCES) })) })),
 foods: z.array(z.object({ name: z.string(), kcal: n, protein: n, carbs: n, fat: n, source: z.enum(SOURCES) })).default([]) });
export async function exportData() { return JSON.stringify({ version: 1, meals: await db.meals.toArray(), foods: await db.foods.toArray() }); }
export async function importData(text: string) {
 const { meals, foods } = Backup.parse(JSON.parse(text)); // ids are stripped, so this merges
 await db.meals.bulkAdd(meals);
 await db.foods.bulkPut(foods);
}