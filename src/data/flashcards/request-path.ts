import type { Flashcard } from '../schemas';
import clientServerRequestLifecycle from './topics/client-server-request-lifecycle';
import httpHttps from './topics/http-https';
import dns from './topics/dns';

export default [...clientServerRequestLifecycle, ...httpHttps, ...dns] satisfies Flashcard[];
