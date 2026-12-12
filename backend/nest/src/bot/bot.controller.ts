import { Controller, Get, Post, Body, Put, Param, Delete, HttpStatus, HttpCode, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { BotService } from './bot.service';
import { CreateBotDto, UpdateBotDto, BotResponseDto, BotListResponseDto } from './bot.dto';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { AuthUser } from '../types/auth';
import { EvaluateStockRequestDto, BotEvaluationResponseDto, BotEvaluationListResponseDto } from './evaluations/bot-evaluation.dto';

@ApiTags('Bots')
@ApiBearerAuth()
@Controller('bots')
export class BotController {
    constructor(private readonly botService: BotService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Maak een nieuwe trading bot aan' })
    create(
        @CurrentUser() user: AuthUser,
        @Body() dto: CreateBotDto,
    ): Promise<BotResponseDto> {
        return this.botService.create(user.userId, dto);
    }

    @Get()
    @ApiOperation({ summary: 'Haal al jouw bots op' })
    findAll(@CurrentUser() user: AuthUser): Promise<BotListResponseDto> {
        return this.botService.findAllByUser(user.userId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Haal één bot op via ID' })
    @ApiParam({ name: 'id', type: Number })
    findOne(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<BotResponseDto> {
        return this.botService.findOne(user.userId, id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Wijzig een bot' })
    @ApiParam({ name: 'id', type: Number })
    update(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateBotDto,
    ): Promise<BotResponseDto> {
        return this.botService.update(user.userId, id, dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een bot' })
    @ApiParam({ name: 'id', type: Number })
    remove(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<void> {
        return this.botService.remove(user.userId, id);
    }

    @Post(':id/evaluate')
    @ApiOperation({ summary: 'Trigger een AI-evaluatie voor een ticker (roept FastAPI aan)' })
    @ApiParam({ name: 'id', type: Number, description: 'Bot ID' })
    evaluate(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: EvaluateStockRequestDto,
    ): Promise<BotEvaluationResponseDto> {
        return this.botService.evaluate(user.userId, id, dto.ticker);
    }

    @Get(':id/evaluations')
    @ApiOperation({ summary: 'Evaluatiegeschiedenis van een bot' })
    @ApiParam({ name: 'id', type: Number })
    findEvaluations(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<BotEvaluationListResponseDto> {
        return this.botService.findEvaluations(user.userId, id);
    }
}
