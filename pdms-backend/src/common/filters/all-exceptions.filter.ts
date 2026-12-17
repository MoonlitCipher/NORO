import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

const isProduction = process.env.NODE_ENV === 'production';
const SANITIZED_ERROR = 'An unexpected error occurred';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message = SANITIZED_ERROR;
    let error = 'InternalServerError';

    if (exceptionResponse) {
      if (typeof exceptionResponse === 'string') {
        message = isProduction ? SANITIZED_ERROR : exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const raw = exceptionResponse as Record<string, unknown>;
        message = (raw.message as string | undefined)
          ? isProduction
            ? SANITIZED_ERROR
            : String(raw.message)
          : SANITIZED_ERROR;
        error = (raw.error as string) || 'InternalServerError';
      }
    } else if (exception instanceof Error) {
      if (isProduction) {
        message = SANITIZED_ERROR;
        error = 'InternalServerError';
        this.logger.error(
          `[${request.method}] ${request.url} - ${status} Error`,
          exception.stack,
        );
      } else {
        message = exception.message;
        error = exception.name;
        this.logger.error(
          `[${request.method}] ${request.url} - ${status} Error: ${exception.message}`,
          exception.stack,
        );
      }
    } else {
      if (isProduction) {
        this.logger.error(
          `[${request.method}] ${request.url} - ${status} Unknown error`,
        );
      } else {
        this.logger.error(
          `[${request.method}] ${request.url} - ${status} Error: ${JSON.stringify(exception)}`,
        );
      }
    }

    response.status(status).json({
      statusCode: status,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}