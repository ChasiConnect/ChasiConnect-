
import {
  CallHandler, ExecutionContext, Injectable, NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable, map } from 'rxjs';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator.js';

export interface ApiResponse {
  success: true;
  message: string;
  data: unknown;
  meta?: Record<string, unknown>;
}

const DEFAULT_MESSAGES: Record<string, string> = {
  GET: 'Fetched successfully',
  POST: 'Created successfully',
  PATCH: 'Updated successfully',
  PUT: 'Updated successfully',
  DELETE: 'Deleted successfully',
};

const SENSITIVE_KEYS = new Set(['password']);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stripSensitive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripSensitive);
  if (!isObject(value) || value instanceof Date || Buffer.isBuffer(value)) {
    return value;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key)) continue;
    clean[key] = stripSensitive(val);
  }
  return clean;
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse> {
    const request = context.switchToHttp().getRequest<Request>();
    const customMessage = this.reflector.getAllAndOverride<string | undefined>(
      RESPONSE_MESSAGE_KEY,
      [context.getHandler(), context.getClass()],
    );
    const message = customMessage ?? DEFAULT_MESSAGES[request.method] ?? 'Success';

    return next.handle().pipe(
      map((result): ApiResponse => {
        const clean = stripSensitive(result);

        // paginated result: { data: [...], meta: {...} }
        if (isObject(clean) && Array.isArray(clean.data) && isObject(clean.meta)) {
          return { success: true, message, data: clean.data, meta: clean.meta };
        }

        // message-only result, e.g. { message: 'Role deleted' }
        if (
          isObject(clean) &&
          typeof clean.message === 'string' &&
          Object.keys(clean).length === 1
        ) {
          return { success: true, message: clean.message, data: null };
        }

        return { success: true, message, data: clean ?? null };
      }),
    );
  }
}