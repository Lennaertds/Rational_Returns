// src/user/user.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { UpdateUserRequestDto, RegisterUserRequestDto, PublicUserResponseDto } from './user.dto';
import { Role } from '../auth/roles';
import * as argon2 from 'argon2';
import { UserRepository } from './user.repository';

@Injectable()
export class UserService {
    constructor(private readonly userRepository: UserRepository) { }

    async register(dto: RegisterUserRequestDto): Promise<PublicUserResponseDto> {
        const passwordHash = await argon2.hash(dto.password);
        const roles: ('user' | 'admin')[] = [Role.USER];

        try {
            const user = await this.userRepository.insert({
                firstName: dto.firstName,
                lastName: dto.lastName,
                email: dto.email,
                passwordHash,
                roles,
            });
            const { passwordHash: _, ...result } = user;
            return result as PublicUserResponseDto;
        } catch (e) {
            if (e?.code === '23505') throw new ConflictException('Email already exists');
            throw e;
        }
    }

    async findAll(): Promise<PublicUserResponseDto[]> {
        return this.userRepository.findAll() as Promise<PublicUserResponseDto[]>;
    }

    async findById(id: number): Promise<PublicUserResponseDto> {
        const user = await this.userRepository.findById(id);
        if (!user) throw new NotFoundException(`User with id ${id} not found`);
        return user as PublicUserResponseDto;
    }

    async updateById(id: number, dto: UpdateUserRequestDto): Promise<PublicUserResponseDto> {
        try {
            const updated = await this.userRepository.update(id, dto);
            if (!updated) throw new NotFoundException(`User with id ${id} not found`);
            return updated as PublicUserResponseDto;
        } catch (e: any) {
            const code = e?.code ?? e?.cause?.code;
            if (code === '23505') throw new ConflictException('Email address is already in use.');
            throw e;
        }
    }

    async deleteById(id: number): Promise<void> {
        const deleted = await this.userRepository.delete(id);
        if (!deleted) throw new NotFoundException(`User with ID ${id} not found.`);
    }

    async updateAvatar(userId: number, avatarUrl: string): Promise<PublicUserResponseDto> {
        const updated = await this.userRepository.updateAvatar(userId, avatarUrl);
        if (!updated) throw new NotFoundException(`User with ID ${userId} not found`);
        return {
            userId: updated.userId,
            firstName: updated.firstName,
            lastName: updated.lastName,
            email: updated.email,
            avatarUrl: updated.avatarUrl,
        };
    }
}
