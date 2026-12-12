// src/user/user.dto.ts
import { IsEmail, MinLength, IsOptional, IsString } from 'class-validator';
import { IsString as NsdIsString } from 'nestjs-swagger-dto';
import { ApiProperty } from '@nestjs/swagger';

// --- REQUEST DTO's (Gebruik nestjs-swagger-dto) ---
export class RegisterUserRequestDto {
    @NsdIsString({ name: 'firstName', minLength: 2, maxLength: 255, example: 'Piet' })
    firstName: string;

    @NsdIsString({ name: 'lastName', minLength: 2, maxLength: 255, example: 'Piraat' })
    lastName: string;

    @IsEmail()
    @ApiProperty({ example: 'piet.piraat@gmail.com' })
    email: string;

    @IsString()
    @MinLength(8)
    @ApiProperty({ minLength: 8 })
    password: string;

}

export class UpdateUserRequestDto {
    @IsOptional()
    @NsdIsString({ name: 'firstName', minLength: 2, example: 'Pietje' })
    firstName?: string;

    @IsOptional()
    @NsdIsString({ name: 'lastName', minLength: 2, example: 'De Grote' })
    lastName?: string;

    @IsEmail()
    @IsOptional()
    @ApiProperty({ example: 'pietje@piraten.nl' })
    email?: string;
}

// --- RESPONSE DTO's (Gebruik @ApiProperty) ---

export class PublicUserResponseDto {
    @ApiProperty({ example: 1 })
    userId: number; 

    @ApiProperty({ example: 'Piet' })
    firstName: string;

    @ApiProperty({ example: 'Piraat' })
    lastName: string;

    @ApiProperty({ example: 'piet.piraat@gmail.com' })
    email: string;

    @ApiProperty({ example: '/uploads/avatars/123-abc.jpg', nullable: true })
    avatarUrl?: string;
}

export class UserListResponseDto {
    @ApiProperty({ type: () => [PublicUserResponseDto] })
    items: PublicUserResponseDto[];
}