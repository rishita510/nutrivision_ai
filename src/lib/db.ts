import Dexie, { type Table } from 'dexie';
import { z } from 'zod';
import type { Item } from './nutrition';
export type Meal = { id?: number; date: string; items: Item[] };
export const db = new Dexie('nutrivision') as Dexie & { meals: Table<Meal, number> };
db.version(1).stores({ meals: '++id,date' });
export const today = () => new Date().toLocaleDateString('en-CA');
const n = z.number().nonnegative();
const Backup = z.object({ version: z.literal(1), meals: z.array(z.object({ date: z.string(), items: z.array(z.object(
 { name: z.string(), grams: n, kcal: n, protein: n, carbs: n, fat: n, source: z.enum(['Local','AI estimate']) })) })) });
export async function exportData() { return JSON.stringify({ version: 1, meals: await db.meals.toArray() }); }
export async function importData(text: string) {
 const { meals } = Backup.parse(JSON.parse(text)); // ids are stripped, so this merges
 await db.meals.bulkAdd(meals);
}
