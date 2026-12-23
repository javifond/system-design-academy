import type { Flashcard } from '../schemas';
import restDesignStatusCodes from './topics/rest-design-status-codes';
import graphqlVsGrpc from './topics/graphql-vs-grpc';
import apiGatewaysBff from './topics/api-gateways-bff';
import longPollingWebsocketsSse from './topics/long-polling-websockets-sse';

export default [
  ...restDesignStatusCodes,
  ...graphqlVsGrpc,
  ...apiGatewaysBff,
  ...longPollingWebsocketsSse,
] satisfies Flashcard[];
