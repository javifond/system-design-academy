import type { GlossaryDraft } from './glossary';

/** Week 6 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_6: GlossaryDraft[] = [
  {
    id: 'dom',
    term: 'DOM',
    expansion: 'Document Object Model',
    short:
      'The tree of nodes a browser builds from a page, and the interface scripts use to read and change it.',
    definition:
      'A living web standard that represents a document as a node tree: some nodes, such as elements, can have children, while others are always leaves. Every node shares one interface, which is why Lesson 25 uses it as an example of the composite pattern.',
    lesson: 'structural-design-patterns',
  },
  {
    id: 'v8',
    term: 'V8',
    short: 'Google’s open-source JavaScript engine, used in Chrome and Node.js.',
    definition:
      'The engine that compiles and runs JavaScript in Chrome and Node.js. Objects with the same properties in the same order share a hidden class that describes their shape, which Lesson 25 compares with the flyweight pattern.',
    lesson: 'structural-design-patterns',
  },
  {
    id: 'tc39',
    term: 'TC39',
    expansion: 'Technical Committee 39 of Ecma International',
    short:
      'The committee that maintains the ECMAScript (JavaScript) standard and tracks proposals for new features by stage.',
    definition:
      'The committee that maintains the ECMAScript specification and publishes the list of proposals for new language features with the stage each has reached. In December 2026 that list placed decorators at Stage 2.7, not yet finished.',
    lesson: 'structural-design-patterns',
  },
];
