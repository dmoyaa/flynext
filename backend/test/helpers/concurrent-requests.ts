import { request } from 'node:http';
import type { OutgoingHttpHeaders } from 'node:http';

interface ConcurrentRequest {
  path: string;
  method?: string;
  headers?: OutgoingHttpHeaders;
  body?: unknown;
}

export function concurrentRequests(baseUrl: string, requests: readonly ConcurrentRequest[]) {
  return Promise.all(requests.map(({ path, method, headers, body }) =>
    new Promise<{ status: number; body: unknown }>((resolve, reject) => {
      const payload = body === undefined ? undefined : JSON.stringify(body);
      const client = request(new URL(path, baseUrl), {
        method,
        agent: false,
        headers: payload === undefined
          ? headers
          : { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload), ...headers },
        timeout: 5000,
      }, response => {
        response.setEncoding('utf8');
        let text = '';
        response.on('data', chunk => { text += chunk; });
        response.once('error', reject);
        response.once('end', () => {
          const contentType = response.headers['content-type'];
          try {
            resolve({
              status: response.statusCode!,
              body: text && contentType?.includes('application/json') ? JSON.parse(text) : text,
            });
          } catch (error) {
            reject(error);
          }
        });
      });
      client.once('timeout', () => client.destroy(new Error('La petición de prueba agotó el tiempo.')));
      client.once('error', reject);
      client.end(payload);
    }),
  ));
}
