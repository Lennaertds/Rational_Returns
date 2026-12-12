// src/user/user.controller.ts

import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    HttpCode,
    UseGuards,
    Param,
    Put,
    UseInterceptors,
    Post,
    UploadedFile,
    ParseFilePipe,
    MaxFileSizeValidator,
    FileTypeValidator
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse, ApiBody, ApiParam, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { UserService } from './user.service';
import {
    RegisterUserRequestDto,
    UpdateUserRequestDto,
    UserListResponseDto,
    PublicUserResponseDto,
} from './user.dto';
import { Public, Roles } from '../auth/decorators/index';
import { Role } from '../auth/roles';
import { CheckUserAccessGuard } from '../auth/guards/userAccess.guard';
import { ParseUserIdPipe } from '../auth/pipes/parseUserId.pipe';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { Session } from '../types/auth';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AvatarUploadInterceptor } from './avatar-upload.interceptor';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('users')
export class UserController {
    constructor(
        private readonly userService: UserService
    ) { }

    // 1. 📢 POST /users (Registreren - Publiek toegankelijk)
    @Public()
    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Registreer een nieuwe gebruiker' })
    @ApiResponse({
        status: 201,
        description: 'Gebruiker succesvol aangemaakt',
        type: PublicUserResponseDto,
    })
    async register(@Body() dto: RegisterUserRequestDto): Promise<PublicUserResponseDto> {
        return await this.userService.register(dto);
    }

    // 2. 📢 GET /users (Alle gebruikers - Alleen Admins)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Haal alle gebruikers op (alleen door admins)' })
    @ApiResponse({
        status: 200,
        description: 'Lijst van alle gebruikers',
        type: UserListResponseDto, 
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized: Geen geldige JWT token',
    })
    @ApiResponse({
        status: 403,
        description: 'Forbidden: Gebruiker heeft geen ADMIN-rol',
    })
    @Get()
    async findAll(): Promise<UserListResponseDto> {
        const users = await this.userService.findAll();
        return { items: users };
    }

    // 3. 📢 GET /users/:id (Haal gebruiker op, inclusief /me - Zelf of Admin)
    @UseGuards(CheckUserAccessGuard)
    @ApiOperation({ summary: 'Haal een gebruiker op via id' })
    @ApiParam({
        name: 'id',
        type: String,
        description: 'De ID van de gebruiker OF de string "me"',
        example: 1,
        required: true,
    })
    @ApiResponse({
        status: 200,
        description: 'De gevraagde gebruiker (als PublicUserResponseDto)',
        type: PublicUserResponseDto,
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized',
    })
    @ApiResponse({
        status: 403,
        description: 'Forbidden: Je probeert een andere gebruiker op te halen zonder Admin te zijn',
    })
    @ApiResponse({
        status: 404,
        description: 'Not Found: Gebruiker bestaat niet',
    })
    @Get(':id')
    async getUserById(
        @Param('id', ParseUserIdPipe) id: 'me' | number,
        @CurrentUser() user: Session,
    ): Promise<PublicUserResponseDto> {
        const userId = id === 'me' ? user.userId : id;
        return await this.userService.findById(userId);
    }

    // 4. 📢 PUT /users/:id (Aanpassen - Zelf of Admin)
    @UseGuards(CheckUserAccessGuard)
    @ApiOperation({ summary: 'Pas een gebruiker aan' })
    @ApiParam({
        name: 'id',
        type: String,
        description: 'De ID van de gebruiker OF de string "me"',
        example: 1,
    })
    @ApiResponse({
        status: 200,
        description: 'Gebruiker succesvol bijgewerkt',
        type: PublicUserResponseDto,
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized',
    })
    @ApiResponse({
        status: 403,
        description: 'Forbidden',
    })
    @ApiResponse({
        status: 404,
        description: 'Not Found',
    })
    @ApiResponse({
        status: 400,
        description: 'Bad Request: Ongeldige invoer',
    })
    @Put(':id')
    async updateUserById(
        @Param('id', ParseUserIdPipe) id: 'me' | number,
        @CurrentUser() user: Session,
        @Body() dto: UpdateUserRequestDto,
    ): Promise<PublicUserResponseDto> {
        return await this.userService.updateById(
            id === 'me' ? user.userId : id,
            dto,
        );
    }

    // 5. 📢 DELETE /users/:id (Verwijderen - Zelf of Admin)
    @HttpCode(HttpStatus.NO_CONTENT)
    @UseGuards(CheckUserAccessGuard)
    @ApiOperation({ summary: 'Verwijder een gebruiker' })
    @ApiParam({
        name: 'id',
        type: String,
        description: 'De ID van de gebruiker OF de string "me"',
        example: 1,
    })
    @ApiResponse({
        status: 204,
        description: 'Gebruiker succesvol verwijderd (No Content)',
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized',
    })
    @ApiResponse({
        status: 403,
        description: 'Forbidden',
    })
    @ApiResponse({
        status: 404,
        description: 'Not Found: Gebruiker bestaat niet',
    })
    @Delete(':id')
    async deleteUserById(
        @Param('id', ParseUserIdPipe) id: 'me' | number,
        @CurrentUser() user: Session,
    ): Promise<void> {
        return await this.userService.deleteById(
            id === 'me' ? user.userId : id,
        );
    }

    // 6. 📢 POST /users/:id/avatar (Uploaden - Zelf of Admin)
    @Post(':id/avatar')
    @HttpCode(HttpStatus.OK)
    @UseGuards(CheckUserAccessGuard)
    @ApiOperation({ summary: 'Upload een profielfoto voor een gebruiker' })
    @ApiResponse({ status: 200, description: 'Avatar succesvol bijgewerkt', type: PublicUserResponseDto })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldig bestandstype of bestand te groot (max 2MB, png/jpeg/jpg)' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Je kunt enkel je eigen avatar wijzigen' })
    @ApiResponse({ status: 404, description: 'Not Found: Gebruiker niet gevonden' })
    @ApiConsumes('multipart/form-data')
    // --- DIT IS DE TOEVOEGING ---
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @UseInterceptors(AvatarUploadInterceptor)
    async uploadAvatar(
        @Param('id', ParseUserIdPipe) id: 'me' | number,
        @CurrentUser() user: Session,
        @UploadedFile(
            new ParseFilePipe({
                validators: [
                    new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), 
                    new FileTypeValidator({ fileType: '.(png|jpeg|jpg)', skipMagicNumbersValidation: true }),
                ],
            }),
        ) file: Express.Multer.File,
    ): Promise<PublicUserResponseDto> {
        const userId = id === 'me' ? user.userId : id;
        const avatarUrl = `/uploads/avatars/${file.filename}`;
        
        return await this.userService.updateAvatar(userId, avatarUrl);
    }
}