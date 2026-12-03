import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { DomainError } from './domain-error';
import { HttpExceptionFilter } from './http-exception.filter';

@Module({
  providers: [
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    {
      provide: APP_PIPE,
      useFactory: () => new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        exceptionFactory: errors => new DomainError(
          'VALIDATION_ERROR',
          'La solicitud contiene datos inválidos.',
          { fields: errors.map(error => error.property) },
        ),
      }),
    },
  ],
})
export class CommonModule {}
