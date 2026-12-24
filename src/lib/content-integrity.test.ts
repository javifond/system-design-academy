import { describe, expect, test } from 'vitest';
import type { Flashcard, GlossaryEntry, LessonFrontmatter, Quiz } from '../data/schemas';
import { GLOSSARY } from '../data/glossary';
import {
  checkCurriculumAcronyms,
  checkIntegrity,
  countVerifyMarkers,
  type IntegrityInput,
} from './content-integrity';
import { TEST_QUIZ } from './test-quiz';

const L1 = 'request-path';
const L2 = 'capacity-and-scaling';
const H1 = 'prompt-context-harness';
const H2 = 'agent-loop';

const frontmatter: LessonFrontmatter = {
  summary: 's',
  milestone: 'm',
  minutes: 30,
  cheatsheet: { bullets: ['a', 'b', 'c'], sayAloud: 'x' },
  numbers: [],
  sources: [
    {
      id: 'rfc9110',
      title: 'HTTP Semantics',
      url: 'https://www.rfc-editor.org/rfc/rfc9110',
      publisher: 'IETF',
      kind: 'rfc',
    },
  ],
  widgets: [],
  related: [L2],
};

const dnsEntry: GlossaryEntry = {
  id: 'dns',
  term: 'DNS',
  expansion: 'Domain Name System',
  short: 'Names to addresses.',
  definition: 'd',
  lesson: L1,
  aliases: [],
  seeAlso: [],
};
const tcpEntry: GlossaryEntry = {
  id: 'tcp',
  term: 'TCP',
  short: 'Reliable transport.',
  definition: 'd',
  lesson: L1,
  aliases: [],
  seeAlso: [],
};
const glossary: GlossaryEntry[] = [dnsEntry, tcpEntry];

const card = (id: string, lesson = L1): Flashcard => ({
  id,
  lesson,
  front: 'Front about DNS',
  back: 'Back',
  kind: 'concept',
});

function valid(): IntegrityInput {
  return {
    lessons: [
      {
        id: L1,
        folder: 'foundations',
        fileNumber: 1,
        data: structuredClone(frontmatter),
        body: 'Text <Cite id="rfc9110" /> and <Term id="tcp">TCP</Term>.',
      },
    ],
    quizzes: { [L1]: { ...structuredClone(TEST_QUIZ), lesson: L1 } },
    flashcards: { [L1]: [card('c1')] },
    glossary: structuredClone(glossary),
  };
}

function firstLesson(input: IntegrityInput): IntegrityInput['lessons'][number] {
  const lesson = input.lessons[0];
  if (!lesson) throw new Error('fixture has no lessons');
  return lesson;
}

function expectOneError(input: IntegrityInput, pattern: RegExp): void {
  const errors = checkIntegrity(input);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(pattern);
}

describe('checkIntegrity', () => {
  test('a valid set has no errors', () => {
    expect(checkIntegrity(valid())).toEqual([]);
  });

  test('lesson must be in the curriculum', () => {
    const input = valid();
    input.lessons.push({
      id: 'made-up',
      folder: 'foundations',
      fileNumber: 2,
      data: structuredClone(frontmatter),
      body: '',
    });
    input.quizzes['made-up'] = { ...TEST_QUIZ, lesson: 'made-up' };
    input.flashcards['made-up'] = [card('c9', 'made-up')];
    expectOneError(input, /"made-up" is not in the curriculum/);
  });

  test('file number must match the curriculum number', () => {
    const input = valid();
    input.lessons[0] = { ...firstLesson(input), fileNumber: 3 };
    expectOneError(input, /file number 3 does not match curriculum number 1/);
  });

  test('written lessons must be a contiguous run from 1', () => {
    const input = valid();
    input.lessons[0] = { ...firstLesson(input), id: L2, fileNumber: 2 };
    input.quizzes = { [L2]: { ...TEST_QUIZ, lesson: L2 } };
    input.flashcards = { [L2]: [card('c1', L2)] };
    input.lessons[0].data.related = [];
    expectOneError(input, /contiguous run from 1; missing: 1/);
  });

  /** Adds a second course's lesson, complete with its quiz and a card. */
  function withHarnessLesson(id: string, fileNumber: number): IntegrityInput {
    const input = valid();
    const data = { ...structuredClone(frontmatter), related: [] };
    input.lessons.push({ id, folder: 'harness-engineering', fileNumber, data, body: '' });
    input.quizzes[id] = { ...TEST_QUIZ, lesson: id };
    input.flashcards[id] = [card('c9', id)];
    return input;
  }

  test('each course numbers its own lessons, so two may have a lesson 1', () => {
    expect(checkIntegrity(withHarnessLesson(H1, 1))).toEqual([]);
  });

  test('a gap is found in the course that has it', () => {
    expectOneError(
      withHarnessLesson(H2, 2),
      /"harness-engineering": written lessons .* contiguous run from 1; missing: 1/,
    );
  });

  test('a lesson file must be in the folder of its own course', () => {
    const input = valid();
    firstLesson(input).folder = 'harness-engineering';
    expectOneError(input, /is in folder "harness-engineering" but belongs to course "foundations"/);
  });

  test('a gap in the written lessons is allowed only when allowLessonGaps is set', () => {
    const input = valid();
    input.lessons[0] = { ...firstLesson(input), id: L2, fileNumber: 2 };
    input.quizzes = { [L2]: { ...TEST_QUIZ, lesson: L2 } };
    input.flashcards = { [L2]: [card('c1', L2)] };
    input.lessons[0].data.related = [];
    expect(checkIntegrity({ ...input, allowLessonGaps: true })).toEqual([]);
    expect(checkIntegrity({ ...input, allowLessonGaps: false })).toHaveLength(1);
  });

  test('each lesson needs a quiz', () => {
    const input = valid();
    input.quizzes = {};
    expectOneError(input, /has no quiz/);
  });

  test('quiz must declare its own lesson', () => {
    const input = valid();
    input.quizzes[L1] = { ...TEST_QUIZ, lesson: L2 } satisfies Quiz;
    expectOneError(input, /declares lesson "capacity-and-scaling"/);
  });

  test('each lesson needs flashcards', () => {
    const input = valid();
    input.flashcards = {};
    expectOneError(input, /has no flashcards/);
  });

  test('Cite ids must exist in sources', () => {
    const input = valid();
    firstLesson(input).body += ' <Cite id="nope" />';
    expectOneError(input, /<Cite id="nope"> has no matching source/);
  });

  test('Term ids must exist in the glossary', () => {
    const input = valid();
    firstLesson(input).body += ' <Term id="nope">x</Term>';
    expectOneError(input, /<Term id="nope"> has no glossary entry/);
  });

  test('related slugs must be in the curriculum', () => {
    const input = valid();
    firstLesson(input).data.related = ['nope'];
    expectOneError(input, /related "nope" is not in the curriculum/);
  });

  test('glossary lessons must be in the curriculum', () => {
    const input = valid();
    input.glossary = [{ ...dnsEntry, lesson: 'nope' }, tcpEntry];
    expectOneError(input, /Glossary "dns": lesson "nope" is not in the curriculum/);
  });

  test('glossary ids must be unique', () => {
    const input = valid();
    input.glossary = [...glossary, { ...tcpEntry, term: 'TCP2' }];
    expectOneError(input, /Glossary id "tcp" is duplicated/);
  });

  test('glossary terms and aliases must be unique', () => {
    const input = valid();
    input.glossary = [...glossary, { ...tcpEntry, id: 'tcp-2' }];
    expectOneError(input, /term or alias "TCP" is used by more than one entry/);
  });

  test('glossary short text must not contain unknown acronyms', () => {
    const input = valid();
    input.glossary = [dnsEntry, { ...tcpEntry, short: 'Uses ZZQ.' }];
    expectOneError(input, /Glossary "tcp": unknown acronym "ZZQ"/);
  });

  test('frontmatter text shown on the page must not contain unknown acronyms', () => {
    const cases: [string, (input: IntegrityInput) => void][] = [
      ['summary', (i) => (firstLesson(i).data.summary = 'About ZZQ.')],
      ['milestone', (i) => (firstLesson(i).data.milestone = 'Explain ZZQ.')],
      [
        'numbers',
        (i) =>
          (firstLesson(i).data.numbers = [
            { label: 'ZZQ handshake', value: '1', illustrative: true },
          ]),
      ],
      [
        'numbers',
        (i) =>
          (firstLesson(i).data.numbers = [
            { label: 'Handshake', value: '1 ZZQ', illustrative: true },
          ]),
      ],
    ];
    for (const [field, breakIt] of cases) {
      const input = valid();
      breakIt(input);
      expectOneError(input, new RegExp(`${field}.*unknown acronym "ZZQ"`));
    }
  });

  test('flashcard ids must be unique', () => {
    const input = valid();
    input.flashcards[L1] = [card('c1'), card('c1')];
    expectOneError(input, /Flashcard id "c1" is duplicated/);
  });

  test('flashcard text must not contain unknown acronyms', () => {
    const input = valid();
    input.flashcards[L1] = [{ ...card('c1'), back: 'About ZZQ' }];
    expectOneError(input, /Flashcard "c1": unknown acronym "ZZQ"/);
  });

  test('flashcard text inside inline code is not checked, as the Markdown pipeline skips it', () => {
    const input = valid();
    input.flashcards[L1] = [{ ...card('c1'), back: 'The `ZZQ` record, and `ZZR` too' }];
    expect(checkIntegrity(input)).toEqual([]);
  });
});

test('countVerifyMarkers counts Verify components', () => {
  expect(countVerifyMarkers('a <Verify>x</Verify> <Verify note="y">z</Verify>')).toBe(2);
  expect(countVerifyMarkers('none')).toBe(0);
});

describe('checkCurriculumAcronyms', () => {
  test('every acronym in lesson and week titles has a glossary entry', () => {
    expect(checkCurriculumAcronyms(GLOSSARY)).toEqual([]);
  });

  test('reports the title and the unknown acronym', () => {
    expect(checkCurriculumAcronyms([])).toContainEqual(
      expect.stringMatching(
        /foundations Lesson 1 title "The request path: DNS, TLS, HTTP": unknown acronym "DNS"/,
      ),
    );
  });
});
