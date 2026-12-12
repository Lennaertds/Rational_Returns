import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ReasoningService } from './reasoning.service';
import { ReasoningLogListResponseDto, ReasoningLogResponseDto } from './reasoning.dto';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { AuthUser } from '../types/auth';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles';

@ApiTags('Reasoning Logs')
@ApiBearerAuth()
@Controller('reasoning')
export class ReasoningController {
    constructor(private readonly reasoningService: ReasoningService) {}

    @Get()
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Alle reasoning logs (admin only)' })
    findAll(): Promise<ReasoningLogListResponseDto> {
        return this.reasoningService.findAll();
    }

    @Get('bot/:botId')
    @ApiOperation({ summary: 'Reasoning logs voor een specifieke bot (eigenaar only)' })
    @ApiParam({ name: 'botId', type: Number })
    findByBot(
        @CurrentUser() user: AuthUser,
        @Param('botId', ParseIntPipe) botId: number,
    ): Promise<ReasoningLogListResponseDto> {
        // Eigendomscheck wordt gedaan in de service via botOwnerUserId
        // Bot-eigendom wordt hier impliciet gecontroleerd door user.userId door te geven
        return this.reasoningService.findByBot(user.userId, botId, user.userId);
    }

    @Get('stock/:ticker')
    @ApiOperation({ summary: 'Reasoning logs voor een specifiek ticker-symbool' })
    @ApiParam({ name: 'ticker', type: String, example: 'AAPL' })
    findByTicker(
        @Param('ticker') ticker: string,
    ): Promise<ReasoningLogListResponseDto> {
        return this.reasoningService.findByTicker(ticker);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Één reasoning log ophalen op ID' })
    @ApiParam({ name: 'id', type: Number })
    findOne(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<ReasoningLogResponseDto> {
        return this.reasoningService.findOneOrFail(id);
    }
}
