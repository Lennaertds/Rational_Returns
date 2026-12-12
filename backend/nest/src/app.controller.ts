// src/app.controller.ts
import { Controller, Get, HttpCode, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { join } from 'path';
import { Public } from './auth/decorators/public.decorator';

@ApiTags('General')
@Controller()
export class AppController {

    @Public()
    @Get()
    @ApiOperation({ summary: 'Live stock ticker frontend' })
    @ApiResponse({ status: 200, description: 'HTML pagina met live stock ticker en avatar preview' })
    getFrontend(@Res() res: Response): void {
        res.sendFile(join(process.cwd(), 'scripts', 'test-sockets.html'));
    }

    @Public()
    @Get('favicon.ico')
    @HttpCode(204)
    @ApiOperation({ summary: 'Favicon (no content)' })
    @ApiResponse({ status: 204, description: 'No Content' })
    getFavicon() {
        return;
    }
}
