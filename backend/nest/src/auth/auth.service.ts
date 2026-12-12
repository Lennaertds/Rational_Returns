// src/auth/auth.service.ts
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { LoginRequestDto } from '../session/session.dto';
import { Role } from './roles';
import { RegisterUserRequestDto } from 'src/user/user.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../user/user.repository';
import * as argon2 from 'argon2';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private readonly userRepository: UserRepository,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    async hashPassword(password: string): Promise<string> {
        const timeCost = Number(this.configService.get('ARGON_TIME_COST')) || 2;
        const memoryCost = Number(this.configService.get('ARGON_MEMORY_COST')) || 1024;

        return argon2.hash(password, {
            type: argon2.argon2id,
            timeCost,
            memoryCost,
        });
    }

    async verifyPassword(password: string, hash: string): Promise<boolean> {
        try {
            return await argon2.verify(hash, password);
        } catch (error) {
            this.logger.error(`Password verification failed: ${error.message}`);
            return false;
        }
    }

    async login({ email, password }: LoginRequestDto): Promise<string> {
        const user = await this.userRepository.findByEmail(email);

        if (!user) {
            throw new UnauthorizedException('The given email and password do not match');
        }

        const isMatch = await this.verifyPassword(password, user.passwordHash);

        if (!isMatch) {
            throw new UnauthorizedException('The given email and password do not match');
        }

        this.logger.log(`Successful login for user ${user.userId}`);
        return this.signJwt(user);
    }

    async register(dto: RegisterUserRequestDto): Promise<{ user: any; token: string }> {
        const passwordHash = await this.hashPassword(dto.password);

        const roles: ('user' | 'admin')[] = [Role.USER];

        const newUser = await this.userRepository.insert({
            firstName: dto.firstName,
            lastName: dto.lastName,
            email: dto.email,
            passwordHash,
            roles,
        });

        const token = await this.signJwt(newUser);
        return { user: newUser, token };
    }

    private async signJwt(user: any): Promise<string> {
        const payload = { sub: user.userId, email: user.email, roles: user.roles };
        return this.jwtService.signAsync(payload);
    }
}
