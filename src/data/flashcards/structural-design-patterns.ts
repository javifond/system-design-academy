import type { Flashcard } from '../schemas';

const lesson = 'structural-design-patterns';

export default [
  {
    id: 'l25-four',
    lesson,
    front: 'Adapter, facade, proxy, decorator: what does each one change?',
    back: 'Adapter: the interface (one shape into another). Facade: the size of the interface (one front for a subsystem). Proxy: access, with the same interface. Decorator: behaviour, with the same interface.',
    kind: 'trade-off',
  },
  {
    id: 'l25-adapter',
    lesson,
    front: 'What matters most when you write an adapter for a vendor?',
    back: 'That your code owns the target interface. Keep the adapter thin: translate names, units, statuses and errors, and let no vendor type leak through.',
    kind: 'concept',
  },
  {
    id: 'l25-bridge',
    lesson,
    front: 'When do you need a bridge, and how is it different from an adapter?',
    back: 'When a hierarchy grows in two directions at once (chart types × renderers). A bridge is designed up front so both sides vary; an adapter is added later to make two existing sides fit.',
    kind: 'trade-off',
  },
  {
    id: 'l25-composite',
    lesson,
    front: 'What does a composite give callers, and what is its classic trade-off?',
    back: 'A leaf and a group answer the same calls, so callers recurse without checking types. If child methods live on the shared interface, leaves must refuse them: the DOM throws a `HierarchyRequestError` when you insert into a text node.',
    kind: 'trade-off',
  },
  {
    id: 'l25-decorator',
    lesson,
    front: 'Why decorators rather than subclasses for caching, logging and retries?',
    back: 'Each behaviour is written once and stacked per use; subclasses multiply with every combination and depend on the parent’s internals. The cost: order matters and each wrapper is a new object.',
    kind: 'trade-off',
  },
  {
    id: 'l25-language-decorators',
    lesson,
    front: 'Where do standard `@` decorators stand in TypeScript and JavaScript?',
    back: 'TypeScript 5.0 (March 2023) accepts them without `--experimentalDecorators`. The proposal itself sat at Stage 2.7 on the TC39 list in December 2026, so it is not finished JavaScript yet.',
    kind: 'number',
  },
  {
    id: 'l25-middleware',
    lesson,
    front: 'Is Express middleware a decorator?',
    back: 'Only loosely. Middleware may end the request-response cycle instead of calling `next()`, which makes it a chain of responsibility; a decorator always delegates.',
    kind: 'concept',
  },
  {
    id: 'l25-facade',
    lesson,
    front: 'What is a facade for, and how does it go wrong?',
    back: 'It gives a subsystem one short front door for the common path, such as `uploadFile()` over a multipart upload. It goes wrong when every team adds a method and it becomes a god object.',
    kind: 'concept',
  },
  {
    id: 'l25-flyweight',
    lesson,
    front: 'Flyweight: intrinsic vs extrinsic state, and where V8 does something similar?',
    back: 'Shared, frozen intrinsic state (a cell style) plus per-use extrinsic state passed in (text, position). V8 gives objects with the same properties in the same order a shared hidden class.',
    kind: 'concept',
  },
  {
    id: 'l25-vue-proxy',
    lesson,
    front: 'Two consequences of Vue 3 building `reactive()` on a `Proxy`?',
    back: 'The proxy is not `===` the original object, and only the proxy is reactive: mutating the original does not trigger updates. Use the proxied state everywhere.',
    kind: 'concept',
  },
  {
    id: 'l25-liskov',
    lesson,
    front: 'Liskov substitution in one line, and why TypeScript types are not enough?',
    back: 'A substitute must keep every promise callers rely on: it may accept more or promise more, never demand more or promise less. Types check shape, not behaviour, so a wrapper can type-check and still break it.',
    kind: 'concept',
  },
  {
    id: 'l25-composition',
    lesson,
    front: 'Why prefer composition to inheritance?',
    back: 'Subclasses depend on their parent’s internals and multiply with combinations. Composition swaps behaviour at run time and tests each piece alone. Keep inheritance for a stable, true “is a” relationship.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
