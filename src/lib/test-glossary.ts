import type { GlossaryEntry } from '../data/schemas';

const entry = (
  id: string,
  term: string,
  expansion: string,
  aliases: string[] = [],
): GlossaryEntry => ({
  id,
  term,
  expansion,
  short: `${expansion} short definition.`,
  definition: `${expansion} definition.`,
  lesson: 'client-server-request-lifecycle',
  aliases,
  seeAlso: [],
});

/** Small fixed glossary so plugin tests don't depend on real content. */
export const TEST_GLOSSARY: readonly GlossaryEntry[] = [
  entry('dns', 'DNS', 'Domain Name System'),
  entry('tcp', 'TCP', 'Transmission Control Protocol'),
  entry('api', 'API', 'Application programming interface'),
  entry('http', 'HTTP', 'Hypertext Transfer Protocol'),
  entry('grpc', 'gRPC', 'gRPC Remote Procedure Calls'),
  entry('l4', 'L4', 'Layer 4'),
  entry('l7', 'L7', 'Layer 7'),
  entry('websocket', 'WebSocket', 'WebSocket protocol', ['WebSockets']),
];
