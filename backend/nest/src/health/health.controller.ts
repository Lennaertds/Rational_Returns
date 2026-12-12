// src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from 'src/auth/decorators';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
    @Get('ping')
    @ApiOperation({ summary: 'Health check — geeft "pong" terug als de server actief is' })
    @ApiResponse({ status: 200, description: 'Server is actief', schema: { example: 'pong' } })
    ping(): string {
        return 'pong';
    }
}
