import type { Quiz } from '../schemas';

export default {
  lesson: 'verification-harnesses',
  q1: {
    prompt:
      'An agent writes a function that converts temperatures, then writes six tests for it. All six pass. The specification says that input below absolute zero must be rejected. The function accepts it, and no test covers it. What is the most useful change to the harness?',
    options: [
      {
        id: 'A',
        text: 'Ask the agent to write 20 tests instead of six.',
        correct: false,
        why: 'The missing case is not a matter of number. The same misunderstanding produced the code and the tests, so 14 more tests from the same author will probably cover more of what it already thought of.',
      },
      {
        id: 'B',
        text: 'Let the agent review its own work once more before it finishes.',
        correct: false,
        why: 'It has no new information, so it will probably agree with itself. A check needs something that the author did not have.',
      },
      {
        id: 'C',
        text: 'Turn each requirement in the specification into a test in a separate session before the code is written, and have the harness run those tests on a clean copy.',
        correct: true,
        why: 'The tests come from the specification and not from the code, so they can disagree with it. Each requirement has a test, so a missing one is visible. The author of the code can neither shape nor change what decides.',
      },
      {
        id: 'D',
        text: 'Require 100% of the lines to be covered by tests.',
        correct: false,
        why: 'Coverage measures the lines that exist. The check for absolute zero was never written, so there is no uncovered line to find. The present code may already be at 100%.',
      },
    ],
  },
  q2: {
    prompt:
      'A team uses a second model to review each change from its coding agent. The critic receives the change and the agent’s description, and is asked, “Is this ready to merge? Answer yes or no.” It says “yes” to 96% of changes. Of those, 11% are later corrected by people. The team wants to replace the critic with a larger model. What do you advise?',
    modelAnswer: `**Do not start with the model.** The way the critic is used would make any model weak. A larger one would probably say “yes” more eloquently.

**What is wrong now.**

1. **It reads the author’s description.** That tells it what to believe. A change that is described well looks right.
2. **The question invites “yes”.** It is broad, and it asks for no work. Nothing shows whether the critic looked.
3. **It has no evidence.** It cannot see the specification, the test results or the running software. It can judge only whether the code looks plausible.
4. **There is no proof in the answer,** so nobody can tell a careful “yes” from a careless one.

**The new critic.**

- **Input:** the original request with its acceptance criteria, the change, the test output from the harness, and read access to the repository. Not the description.
- **Task:** for each criterion, give the line that meets it, or say “not met”. Then list anything that could break existing behaviour, with the steps to show it.
- **Output:** structured. Each finding has a file, a line, a reason and how sure it is. Findings without a location are dropped by code.
- **A decision by rule, not by feeling:** any criterion “not met”, or a proven fault, sends it back.

**Measure it.** Now we have two numbers to improve: 11% of approved changes were wrong, and we do not know how many good ones it stops. I take 60 past changes, half of them known to be bad, and run the old and the new critic on them. I look at both mistakes: bad work approved, and good work stopped. A person judges the cases where the two disagree.

**Then** try the larger model, on the same 60. If it finds more, compare its price with the cost of a correction by a person.

**Move work out of the critic.** Look at the 11%. If a third of them are missing error handling, write a lint rule. If some are missing tests, count the tests. What remains is the part that needs judgement.

**Keep people** on risky areas, such as payments and permissions, whatever the critic says. And plant a bad change each week, to see whether it is still awake.`,
    rubric: [
      {
        id: 'not-model',
        criterion:
          'Advises changing the inputs and the question before the model, and gives the reason.',
        points: 2,
      },
      {
        id: 'summary',
        criterion:
          'Removes the author’s description, and gives the specification and real test output instead.',
        points: 2,
      },
      {
        id: 'questions',
        criterion: 'Replaces the yes or no question with specific ones that need proof.',
        points: 2,
      },
      {
        id: 'measure',
        criterion:
          'Measures both kinds of mistake on known cases, and compares old, new and larger model on the same set.',
        points: 2,
      },
      {
        id: 'to-code',
        criterion: 'Turns repeated findings into tests or lint rules.',
        points: 1,
      },
      {
        id: 'people',
        criterion: 'Keeps people for risky changes, or checks the critic with planted faults.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'An agent will translate a 200-page help centre from English into six languages, and update it each week. Few people in the company speak all the languages. There are no unit tests for a translation. Design the verification: what counts as evidence, which checks run in what order, how retries work, and what people do.',
    modelAnswer: `**What does “done” mean?** I split “a good translation” into parts that can be checked.

1. **Complete:** every heading, step, table and warning is there.
2. **Safe:** product names, button labels, numbers, links and code are correct.
3. **Accurate:** the meaning is the same.
4. **Natural:** a native speaker would write it this way.

The first two can be checked by code. The third needs a critic. The fourth needs a critic and a sample read by people.

**The checks, cheapest first.**

1. **Structure (code).** The same number of headings, steps, tables, links and images. The same numbers and code blocks.
2. **Terms (code).** A glossary with the approved translation of each product term, approved once by a person for each language. Button labels are compared with the real product’s language files, so the text says exactly what the user sees.
3. **Meaning (critic).** A fresh session translates the result back to English without seeing the original. A second one compares the two versions, sentence by sentence, and lists differences in meaning, with both sentences quoted. Special attention to “must”, “not” and conditions.
4. **Style (critic).** A rubric for each language: formal or informal address, sentence length, no English word order. Written with one native speaker.
5. **People.** See below.

**Retries.** A failure goes back with the exact sentence and the reason, not “try again”. Only that section is translated again. Three attempts, then the section goes to a person. If the same term fails in many sections, stop the run: the glossary is wrong, not the translation.

**What people do.**

- Before the start: approve the glossary and the style rules for each language.
- First week: a native speaker reads 20 pages in each language, chosen to include the most visited and the most dangerous. We compare their judgement with the critic’s, and adjust the rubric until they agree on most cases.
- Later: a sample of 5% each week, and every page with a warning, a price or a legal text.
- Readers: a “Is something wrong on this page?” link in each language. Each report becomes a test case.

**Updates.** Only changed sections are translated again. The rest stays word for word, so that approved text does not drift.

**Protecting the checks.** The glossary and the rules are read-only for the agent. If it believes that a term is wrong, it can propose a change, and a person decides.

**Do the checks work?** I plant faults: a missing “not”, a wrong number, a swapped button name. Code must find all of the second and third kinds. For the first, I measure how many the critic finds, because that number tells me how much I need people.

**What I tell the company.** We can prove that pages are complete and that terms and numbers are correct. Accuracy is very likely, not proven. Style is a sample. For pages where a mistake can hurt someone, a person reads every version.`,
    rubric: [
      {
        id: 'split',
        criterion: 'Splits “good translation” into parts, and says which can be decided by code.',
        points: 2,
      },
      {
        id: 'code-first',
        criterion: 'Runs checks in code for structure, numbers and terms before any model judges.',
        points: 2,
      },
      {
        id: 'critic',
        criterion:
          'Uses a critic in a fresh context for meaning, with specific questions and quoted proof.',
        points: 2,
      },
      {
        id: 'people',
        criterion:
          'Uses people where they add most: the glossary, comparison with the critic, risky pages and samples.',
        points: 2,
      },
      {
        id: 'retries',
        criterion: 'Limits retries, returns the exact fault, and notices a shared cause.',
        points: 1,
      },
      {
        id: 'honest',
        criterion:
          'Says what is proven and what is only likely, or measures the checks with planted faults.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
