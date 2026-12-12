// test/helpers/create-app.ts
import {
    INestApplication,
    ValidationPipe,
    BadRequestException,
} from '@nestjs/common';
import { TestingModule, Test } from '@nestjs/testing';
import { ValidationError } from 'class-validator';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../../src/app.module';
import { DrizzleQueryErrorFilter } from '../../src/drizzle/drizzle-query-error.filter';
import { HttpExceptionFilter } from '../../src/lib/http-exception.filter';
import { AuthGuard } from '../../src/auth/guards/auth.guard';
import { RolesGuard } from '../../src/auth/guards/roles.guard';

export async function createTestApp(): Promise<INestApplication> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
    }).compile();

    const app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalFilters(new DrizzleQueryErrorFilter());
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            forbidNonWhitelisted: true,
            forbidUnknownValues: true,
            exceptionFactory: (errors: ValidationError[] = []) => {
                const formattedErrors = errors.reduce((acc, err) => {
                    acc[err.property] = Object.values(err.constraints || {});
                    return acc;
                }, {} as Record<string, string[]>);

                return new BadRequestException({
                    details: { body: formattedErrors },
                });
            },
        }),
    );

    const reflector = app.get(Reflector);
    const jwtService = app.get(JwtService);
    const configService = app.get(ConfigService);
    app.useGlobalGuards(
        new AuthGuard(jwtService, configService, reflector),
        new RolesGuard(reflector),
    );

    await app.init();
    return app;
}