// Visible text for the hash ring widget, kept out of the view so a test can check acronyms.

export const COPY = {
  title: '1,000 keys on a hash ring',
  intro:
    'The same 1,000 keys are spread over the nodes two ways: on a hash ring, and by hash mod N. Add or remove a node, or change how many points each node has on the ring, and compare how many keys move and how even the load is.',
  assumption:
    'Each key and each node point is placed by a 32-bit hash of its name. A key belongs to the first node point clockwise from it. Keys that moved in the last change are drawn larger.',
  vnodesLegend: 'Points on the ring per node',
  vnodesOne: '1 point',
  vnodesSixteen: '16 virtual nodes (Cassandra’s default since 4.0)',
  add: 'Add a node',
  noChange: 'Add or remove a node, or switch the points per node, to see how many keys move.',
} as const;
