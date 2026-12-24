import { z } from 'zod';
export const PROVIDERS = {
 openai: { url: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
 gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash' },
 ollama: { url: 'http://localhost:11434/v1', model: 'llava' }
};
const n = z.number().nonnegative();
const Reply = z.object({ items: z.array(z.object({ name: z.string(), grams: n, kcal: n, protein: n, carbs: n, fat: n })) });
export async function analyze(cfg: { url: string; model: string; key: string }, text: string, image?: string) {
 const content: object[] = [{ type: 'text', text:
  'List the foods in this meal. Reply only with JSON {"items":[{"name","grams","kcal","protein","carbs","fat"}]}. grams is the portion; the other numbers are PER 100 g. No advice. Meal notes: ' + text }];
 if (image) content.push({ type: 'image_url', image_url: { url: image } });
 const res = await fetch(`${cfg.url}/chat/completions`, { method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cfg.key && { Authorization: `Bearer ${cfg.key}` }) },
  body: JSON.stringify({ model: cfg.model, messages: [{ role: 'user', content }] }) });
 if (!res.ok) throw new Error(`Provider error ${res.status}. Check key and model in Settings.`);
 const raw: string = (await res.json()).choices[0].message.content;
 return Reply.parse(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))).items;
}
export async function shrink(file: File) {
 const img = await createImageBitmap(file), s = Math.min(1, 1024 / Math.max(img.width, img.height));
 const c = document.createElement('canvas'); c.width = img.width*s; c.height = img.height*s;
 c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
 return c.toDataURL('image/jpeg', .8);
}
