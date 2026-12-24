import { expect, test } from 'vitest';
import { makeItem, total } from './nutrition';
test('scales and totals', () => {
 const a = makeItem('Egg', 50)!;
 expect(total([a, a]).kcal).toBeCloseTo(143);
 expect(makeItem('unknown', 50)).toBeNull();
});
