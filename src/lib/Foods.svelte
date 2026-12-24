<script lang="ts">
 import { onMount } from 'svelte';
 import { db } from './db';
 import { searchOFF, searchUSDA } from './resolver';
 import type { Food } from './nutrition';
 let { onchange }: { onchange: () => Promise<void> } = $props();
 let q = $state(''), key = $state(''), msg = $state(''), saved = $state<Food[]>([]), results = $state<Food[]>([]);
 let c = $state({ name: '', kcal: 0, protein: 0, carbs: 0, fat: 0 });
 const list = async () => saved = await db.foods.toArray();
 onMount(() => { list(); key = localStorage.getItem('usdaKey') ?? ''; });
 async function save(f: Food) {
  await db.foods.put($state.snapshot(f)); await list(); await onchange(); msg = `Saved ${f.name}`;
 }
 async function remove(name: string) { await db.foods.delete(name); await list(); await onchange(); }
 async function search(fn: () => Promise<Food[]>) {
  msg = 'Searching…';
  try { results = await fn(); msg = results.length ? '' : 'Nothing found'; }
  catch (e) { msg = e instanceof Error ? e.message : 'Search failed'; }
 }
 function custom() {
  const name = c.name.trim().toLowerCase();
  if (name && [c.kcal, c.protein, c.carbs, c.fat].every(n => n >= 0)) save({ ...c, name, source: 'Custom' });
  else msg = 'Enter a name and values of 0 or more';
 }
</script>
<p role="status">{msg}</p>
<h2>Find online</h2>
<label>Food name<input bind:value={q}></label>
<button disabled={!q} onclick={() => search(() => searchOFF(q))}>Open Food Facts</button>
<button disabled={!q} onclick={() => search(() => searchUSDA(q, key))}>USDA</button>
<label>USDA key (optional)<input type="password" bind:value={key} onchange={() => localStorage.setItem('usdaKey', key)}></label>
<ul>{#each results as f}<li>{f.name}: {Math.round(f.kcal)} kcal per 100 g ({f.source})
 <button onclick={() => save(f)}>Save</button></li>{/each}</ul>
<h2>Custom food (per 100 g)</h2>
<label>Name<input bind:value={c.name}></label>
<label>kcal<input type="number" min="0" bind:value={c.kcal}></label>
<label>Protein (g)<input type="number" min="0" bind:value={c.protein}></label>
<label>Carbs (g)<input type="number" min="0" bind:value={c.carbs}></label>
<label>Fat (g)<input type="number" min="0" bind:value={c.fat}></label>
<button onclick={custom}>Add food</button>
<h2>My foods</h2>
<ul>{#each saved as f}<li>{f.name} ({f.source}) <button onclick={() => remove(f.name)}>Delete</button></li>{:else}<li>None yet</li>{/each}</ul>