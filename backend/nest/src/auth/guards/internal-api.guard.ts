import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { IS_INTERNAL_KEY } from '../decorators/internal.decorator';
import { Request } from 'express';

@Injectable()
export class InternalApiGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly configService: ConfigService,
    ) {}

    canActivate(context: ExecutionContext): boolean {
        const isInternal = this.reflector.getAllAndOverride<boolean>(IS_INTERNAL_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!isInternal) return true;

        const request = context.switchToHttp().getRequest<Request>();
        const providedKey = request.headers['x-internal-api-key'];
        const expectedKey = this.configService.get<string>('INTERNAL_API_KEY');

        if (!expectedKey) {
            throw new UnauthorizedException('INTERNAL_API_KEY is niet geconfigureerd op de server');
        }

        if (providedKey !== expectedKey) {
            throw new UnauthorizedException('Ongeldige interne API-sleutel');
        }

        return true;
    }
}
