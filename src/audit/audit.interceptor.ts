import {  CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service.js';

const METHOD_TO_ACTION: Record<string, string> = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};


const TABLE_ALIASES: Record<string, string> = { projects: 'farming_projects' };

const SENSITIVE_PARTS = ['password', 'token', 'secret', 'authorization'];
const SKIPPED_ROUTES = ['auth/login'];

function sanitize(value: unknown): any {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_PARTS.some((part) => key.toLowerCase().includes(part))) continue;
      clean[key] = sanitize(val);
    }
    return clean;
  }
  return value;
}

type HandlerResult = { id?: unknown; data?: { id?: unknown } } | null | undefined;

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest<Request>();
    const action = METHOD_TO_ACTION[req.method];
    if (!action) return next.handle(); // GET etc. are not audited

    
    const segments = String(req.route?.path ?? req.path).split('/').filter(Boolean);
    const parts = segments[0] === 'api' ? segments.slice(1) : segments;
    if (SKIPPED_ROUTES.includes(parts.slice(0, 2).join('/'))) return next.handle();

    const resource = parts[0] ?? 'unknown';
    const tableName = TABLE_ALIASES[resource] ?? resource.replace(/-/g, '_');
    const metadata = this.dataSource.entityMetadatas.find(
      (m) => m.tableName === tableName,
    );

    const idFromUrl = Number(req.params.id);
    const paramId = Number.isInteger(idFromUrl) ? idFromUrl : null;


    let oldValues: Record<string, unknown> | null = null;
    if (action !== 'CREATE' && metadata && paramId !== null) {
      try {
        const row = await this.dataSource.manager.findOne(metadata.target as any, {
          where: { id: paramId } as any,
        });
        oldValues = row ? sanitize(row) : null;
      } catch (error) {
        this.logger.warn(`Could not load old values: ${String(error)}`);
      }
    }

    const newValues = action === 'DELETE' ? null : sanitize(req.body);
    const user = (req as any).user as { userId?: number; role?: string } | undefined;
    const incomingRequestId = req.headers['x-request-id'];

    return next.handle().pipe(
      tap((result: HandlerResult) => {
        const createdId = result?.data?.id ?? result?.id;
        const entityId =
          paramId ?? (typeof createdId === 'number' ? createdId : null);

        void this.auditService
          .record({
            user_id: user?.userId ?? null,
            user_role: user?.role ?? null,
            action,
            entity: resource,
            entity_id: entityId,
            old_values: oldValues,
            new_values: newValues,
            ip_address: (req.ip ?? req.socket?.remoteAddress ?? null)?.slice(0, 45) ?? null,
            request_id: typeof incomingRequestId === 'string' ? incomingRequestId : null,
          })
          .catch((error) => this.logger.error(`Audit write failed: ${String(error)}`));
      }),
    );
  }
}