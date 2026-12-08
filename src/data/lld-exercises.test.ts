import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { GLOSSARY } from './glossary';
import { LLD_EXERCISES } from './lld-exercises';
import { LldExerciseSchema, LldExercisesSchema } from './schemas';
import { buildTermIndex, findTerms } from '../lib/acronyms';

const rubric = ['a', 'b', 'c', 'd'].map((id) => ({ id, criterion: `Criterion ${id}`, points: 1 }));
const valid = {
  id: 'payment-adapter',
  title: 'Two payment providers, one interface',
  pattern: 'adapter',
  prompt: 'Write an adapter.',
  starter: 'export interface PaymentGateway {}',
  solution: 'export class Adapter {}',
  rubric,
  followUps: ['One?', 'Two?'],
};

describe('LldExerciseSchema', () => {
  test('accepts a complete exercise', () => {
    expect(LldExerciseSchema.safeParse(valid).success).toBe(true);
  });

  test('accepts only the seven structural patterns', () => {
    for (const pattern of [
      'adapter',
      'bridge',
      'composite',
      'decorator',
      'facade',
      'flyweight',
      'proxy',
    ])
      expect(LldExerciseSchema.safeParse({ ...valid, pattern }).success).toBe(true);
    expect(LldExerciseSchema.safeParse({ ...valid, pattern: 'singleton' }).success).toBe(false);
  });

  test('needs at least four rubric items, with unique ids', () => {
    expect(LldExerciseSchema.safeParse({ ...valid, rubric: rubric.slice(0, 3) }).success).toBe(
      false,
    );
    const duplicate = [...rubric.slice(0, 3), { ...rubric[0] }];
    expect(LldExerciseSchema.safeParse({ ...valid, rubric: duplicate }).success).toBe(false);
  });

  test('needs at least two follow-ups, a lower-case id and non-empty code', () => {
    expect(LldExerciseSchema.safeParse({ ...valid, followUps: ['One?'] }).success).toBe(false);
    expect(LldExerciseSchema.safeParse({ ...valid, id: 'Payment Adapter' }).success).toBe(false);
    expect(LldExerciseSchema.safeParse({ ...valid, starter: '' }).success).toBe(false);
    expect(LldExerciseSchema.safeParse({ ...valid, solution: '' }).success).toBe(false);
  });

  test('a list of exercises rejects duplicate ids', () => {
    expect(LldExercisesSchema.safeParse([valid, { ...valid, id: 'other' }]).success).toBe(true);
    expect(LldExercisesSchema.safeParse([valid, { ...valid }]).success).toBe(false);
  });
});

describe('LLD_EXERCISES', () => {
  const source = (file: string): string =>
    readFileSync(new URL(`./lld/${file}`, import.meta.url), 'utf8');

  test('has the adapter, decorator and composite exercises the plan asks for', () => {
    expect(LLD_EXERCISES.length).toBeGreaterThanOrEqual(3);
    const patterns = LLD_EXERCISES.map((exercise) => exercise.pattern);
    for (const pattern of ['adapter', 'decorator', 'composite'] as const)
      expect(patterns).toContain(pattern);
  });

  test('shows the exact source of each starter and solution module', () => {
    for (const exercise of LLD_EXERCISES) {
      expect(exercise.starter).toBe(source(`${exercise.id}.starter.ts`));
      expect(exercise.solution).toBe(source(`${exercise.id}.solution.ts`));
    }
  });

  test('every solution module has its own behaviour tests', () => {
    for (const exercise of LLD_EXERCISES)
      expect(source(`${exercise.id}.solution.test.ts`)).toMatch(/\btest\(/);
  });

  test('prompt, rubric and follow-ups use only acronyms with glossary entries', () => {
    const index = buildTermIndex(GLOSSARY);
    for (const exercise of LLD_EXERCISES) {
      const prose = [
        exercise.title,
        exercise.prompt,
        ...exercise.rubric.map((item) => item.criterion),
        ...exercise.followUps,
      ]
        .join('\n')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`]*`/g, ' ');
      const unknown = findTerms(prose, index)
        .filter((hit) => !hit.entry)
        .map((hit) => hit.token);
      expect(unknown, exercise.id).toEqual([]);
    }
  });
});
