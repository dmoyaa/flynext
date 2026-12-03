import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DomainError } from './domain-error';

const httpErrors: Record<number, { code: string; message: string }> = {
  400: { code: 'VALIDATION_ERROR', message: 'La solicitud contiene datos inválidos.' },
  401: { code: 'UNAUTHENTICATED', message: 'Debes iniciar sesión.' },
  403: { code: 'FORBIDDEN_ROLE', message: 'No tienes permiso para realizar esta acción.' },
  404: { code: 'NOT_FOUND', message: 'La ruta solicitada no existe.' },
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const response = host.switchToHttp().getResponse();

    if (exception instanceof DomainError) {
      const { code, message, details, status } = exception;
      httpAdapter.reply(response, { error: { code, message, details } }, status);
      return;
    }

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const { code, message } = httpErrors[status] ?? (status >= 500
      ? { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' }
      : { code: 'HTTP_ERROR', message: 'No se pudo procesar la solicitud.' });
    httpAdapter.reply(response, { error: { code, message, details: {} } }, status);
  }
}
