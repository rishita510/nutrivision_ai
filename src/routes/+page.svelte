<script lang="ts">
 import { onMount } from 'svelte';
 import { base } from '$app/paths';
 import Foods from '$lib/Foods.svelte';
 import { db, today, exportData, importData, type Meal } from '$lib/db';
 import { FOODS, setLibrary, makeItem, total, type Food, type Item } from '$lib/nutrition';
 import { PROVIDERS, analyze, shrink } from '$lib/ai';
 const tabs = ['Today','Log','Diary','Foods','Settings'];
 let tab = $state('Today'), meals = $state<Meal[]>([]), draft = $state<Item[]>([]);
 let name = $state(''), grams = $state(100), notes = $state(''), oil = $state(0), msg = $state(''), busy = $state(false);
 let photo = $state<File>(), provider = $state<keyof typeof PROVIDERS>('openai');
 let cfg = $state({ ...PROVIDERS.openai, key: '' });
 const day = $derived(total(meals.filter(m => m.date === today()).flatMap(m => m.items)));
 const week = $derived([...Array(7)].map((_, i) => {
  const d = new Date(); d.setDate(d.getDate() - 6 + i); const date = d.toLocaleDateString('en-CA');
  return { date, kcal: total(meals.filter(m => m.date === date).flatMap(m => m.items)).kcal };
 }));
 let month = $state(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
 let picked = $state(today());
 const nice = (d: string, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(d + 'T00:00').toLocaleDateString('en-IN', o);
 const cells = $derived([
  ...Array(month.getDay()).fill(''),
  ...Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() },
   (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1).toLocaleDateString('en-CA'))
 ] as string[]);
 const shown = $derived(meals.filter(m => m.date === picked));
 const shift = (n: number) => month = new Date(month.getFullYear(), month.getMonth() + n, 1);
 let names = $state(Object.keys(FOODS)), seed: Food[] = [];
 async function refresh() {
  setLibrary([...seed, ...await db.foods.toArray()]);
  names = Object.keys(FOODS);
 }
 const load = async () => meals = await db.meals.orderBy('date').reverse().toArray();
 const rescale = (i: Item, g: number): Item => {
  const r = g / i.grams;
  return { ...i, grams: g, kcal: i.kcal*r, protein: i.protein*r, carbs: i.carbs*r, fat: i.fat*r };
 };
 async function regram(meal: Meal, k: number, g: number) {
  if (!(g > 0)) return;
  const m = $state.snapshot(meal);
  m.items[k] = rescale(m.items[k], g);
  await db.meals.put(m); await load();
 }
 onMount(() => { load(); run(async () => {
   const r = await fetch(`${base}/data/foods.json`); if (r.ok) seed = await r.json(); await refresh(); }); const s = localStorage.getItem('cfg'); if (s) ({ provider, cfg } = JSON.parse(s)); });
 const saveCfg = () => localStorage.setItem('cfg', JSON.stringify({ provider, cfg }));
 async function run(fn: () => Promise<unknown>) {
  busy = true; msg = '';
  try { await fn(); } catch (e) { msg = e instanceof Error ? e.message : 'Something went wrong'; }
  busy = false;
 }
 function add() {
  const item = makeItem(name, grams);
  if (item) { draft.push(item); name = ''; msg = ''; } else msg = 'Pick a listed food and enter grams, or use AI.';
 }
 const ai = () => run(async () => {
  const found = await analyze(cfg, notes, photo && await shrink(photo));
  draft.push(...found.flatMap(f => makeItem(f.name, f.grams, f) ?? []));
  const added = makeItem('oil', oil * 0.92); if (added) draft.push(added);
 });
 const save = () => run(async () => {
  await db.meals.add({ date: today(), items: $state.snapshot(draft), ...(photo && { photo: await shrink(photo) }) });
  draft = []; photo = undefined; notes = ''; oil = 0; await load(); tab = 'Today';
 });
 async function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([await exportData()])); a.download = 'nutrivision-backup.json'; a.click();
 }
</script>
<main>
<h1 class="text-2xl font-bold">NutriVision AI</h1>
<p class="text-sm">Estimates for information only, not medical or dietary advice.</p>
<nav>{#each tabs as t}<button aria-pressed={tab === t} onclick={() => tab = t}>{t}</button>{/each}</nav>
<p role="status">{busy ? 'Working…' : msg}</p>
{#if tab === 'Today'}
 <p class="text-4xl font-bold">{Math.round(day.kcal)} kcal</p>
 <p>Protein {day.protein.toFixed(0)} g, carbs {day.carbs.toFixed(0)} g, fat {day.fat.toFixed(0)} g</p>
 <h2>Last 7 days</h2>
 {#each week as w}<label class="block">{nice(w.date)}: {Math.round(w.kcal)} kcal
  <meter class="w-full" max={Math.max(1, ...week.map(x => x.kcal))} value={w.kcal}></meter></label>{/each}
{:else if tab === 'Log'}
 <h2>Add a food (works offline)</h2>
 <label>Food<input list="foods" bind:value={name}></label>
 <datalist id="foods">{#each names as f}<option value={f}></option>{/each}</datalist>
 <label>Grams<input type="number" min="1" bind:value={grams}></label>
 <button onclick={add}>Add food</button>
 <h2>Or estimate with AI</h2>
 <label>Photo<input type="file" accept="image/*" onchange={e => photo = e.currentTarget.files?.[0]}></label>
 <label>Description and cooking method<textarea bind:value={notes}></textarea></label>
 <label>Added oil (ml), not counted in the description<input type="number" min="0" bind:value={oil}></label>
 <button disabled={busy || (!photo && !notes)} onclick={ai}>Estimate meal</button>
 <ul>{#each draft as i, k}<li>{i.name}, {Math.round(i.kcal)} kcal ({i.source})
  <label>Grams<input type="number" min="1" value={Math.round(i.grams)}
    onchange={e => { const g = e.currentTarget.valueAsNumber; if (g > 0) draft[k] = rescale(draft[k], g); }}></label>
  <button onclick={() => draft.splice(k, 1)}>Remove</button></li>{/each}</ul>
 {#if draft.length}
  {@const k = total(draft).kcal}
  {@const u = draft.some(i => i.source === 'AI estimate') ? 0.3 : 0.1}
  <p>About {Math.round(k)} kcal (rough range {Math.round(k*(1-u))} to {Math.round(k*(1+u))})</p>
  <button onclick={save}>Save meal</button>
 {/if}
{:else if tab === 'Diary'}
 <div class="head">
  <button aria-label="Previous month" onclick={() => shift(-1)}>‹</button>
  <strong>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
  <button aria-label="Next month" onclick={() => shift(1)}>›</button>
 </div>
 <div class="cal">
  {#each ['Su','Mo','Tu','We','Th','Fr','Sa'] as d}<small>{d}</small>{/each}
  {#each cells as d}
   {#if d}<button class:has={meals.some(m => m.date === d)} aria-pressed={picked === d}
     aria-label={nice(d) + (meals.some(m => m.date === d) ? ', has meals' : '')}
     onclick={() => picked = d}>{Number(d.slice(8))}</button>
   {:else}<span></span>{/if}
  {/each}
 </div>
 <h2>{nice(picked, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
 {#if shown.length}<p>Total: {Math.round(total(shown.flatMap(m => m.items)).kcal)} kcal</p>
 {:else}<p>No meals on this day.</p>{/if}
 <ul>{#each shown as m}<li>{Math.round(total(m.items).kcal)} kcal
  {#if m.photo}<img class="rounded-xl my-2 max-h-48" src={m.photo} alt={'Meal: ' + m.items.map(i => i.name).join(', ')}>{/if}
  {#each m.items as i, k}<label>{i.name} (grams, {i.source})<input type="number" min="1" value={i.grams}
    onchange={e => regram(m, k, e.currentTarget.valueAsNumber)}></label>{/each}
  <button onclick={() => run(async () => { await db.meals.delete(m.id!); await load(); })}>Delete</button></li>{/each}</ul>
{:else if tab === 'Foods'}
 <Foods onchange={refresh} />
{:else}
 <label>Provider<select bind:value={provider} onchange={() => { cfg = { ...PROVIDERS[provider], key: '' }; saveCfg(); }}>
  {#each Object.keys(PROVIDERS) as p}<option>{p}</option>{/each}</select></label>
 <label>Model<input bind:value={cfg.model} onchange={saveCfg}></label>
 <label>API key (stored only in this browser)<input type="password" bind:value={cfg.key} onchange={saveCfg}></label>
 <button onclick={download}>Export data</button>
 <label>Import backup<input type="file" accept=".json" onchange={e => { const f = e.currentTarget.files?.[0];
  if (f) run(async () => { await importData(await f.text()); await load(); await refresh(); msg = 'Backup imported'; }); }}></label>
{/if}
</main>

<style>
 .head { display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; }
 .cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: .25rem; text-align: center; }
 .cal button { padding: .5rem 0; margin: 0; border: 2px solid transparent; }
 .cal button.has { border-color: var(--lime); }
</style>