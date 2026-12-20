// r111 (L19-4): globais do runtime Cloudflare Workers para o typecheck
// do servidor (autoridade coop) entrar no portão sem @cloudflare/workers-types.
declare class WebSocketPair { 0: WebSocket; 1: WebSocket; }
interface ResponseInit { webSocket?: WebSocket; }
