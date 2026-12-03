import type { INestApplication } from '@nestjs/common';
import { ConfigService } from './config/config.service';
import { RealtimeIoAdapter } from './realtime/realtime-io.adapter';

export function configureApp(app: INestApplication): void {
  const { corsOrigin } = app.get(ConfigService);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: corsOrigin });
  app.useWebSocketAdapter(new RealtimeIoAdapter(app, corsOrigin));
}
