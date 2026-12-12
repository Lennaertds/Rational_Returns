import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ShockEventsService } from './shock-events.service';
import { CreateShockEventDto, ShockEventListResponseDto, ShockEventResponseDto } from './shock-events.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles';
import { InternalOnly } from '../auth/decorators/index';

@ApiTags('Shock Events')
@ApiBearerAuth()
@Controller('shock-events')
export class ShockEventsController {
    constructor(private readonly shockEventsService: ShockEventsService) {}

    @Get()
    @ApiOperation({ summary: 'Actieve marktschokken ophalen' })
    findActive(): Promise<ShockEventListResponseDto> {
        return this.shockEventsService.findActive();
    }

    @Get('history')
    @ApiOperation({ summary: 'Volledige shock event geschiedenis' })
    findAll(): Promise<ShockEventListResponseDto> {
        return this.shockEventsService.findAll();
    }

    @Post()
    @InternalOnly()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Nieuw shock event aanmaken — enkel via interne API-sleutel (FastAPI)' })
    create(@Body() dto: CreateShockEventDto): Promise<ShockEventResponseDto> {
        return this.shockEventsService.create(dto);
    }

    @Patch(':id/resolve')
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Shock event markeren als opgelost (admin only)' })
    @ApiParam({ name: 'id', type: Number })
    resolve(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<ShockEventResponseDto> {
        return this.shockEventsService.resolve(id);
    }
}
