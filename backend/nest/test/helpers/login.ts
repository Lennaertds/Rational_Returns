// test/helpers/login.ts
import * as dotenv from 'dotenv';
dotenv.config();
import { INestApplication, Logger } from '@nestjs/common';
import { AuthService } from '../../src/auth/auth.service';

const logger = new Logger('LoginHelper');

export const login = async (
    app: INestApplication, 
    email?: string, 
    password?: string
): Promise<string> => {
    const authService = app.get(AuthService);
    
    const finalEmail = email ?? process.env.SEED_USER_EMAIL;
    const finalPassword = password ?? process.env.SEED_USER_PASSWORD;

    // // DEBUG LOG
    // console.log(`[DEBUG-LOGIN] Poging tot inloggen met: Email="${finalEmail}", Password="${finalPassword ? '*******' : 'MISSING'}"`);

    if (!finalEmail || !finalPassword) {
        throw new Error(`Login failed: ENV variables missing. USER_EMAIL: ${process.env.SEED_USER_EMAIL}`);
    }

    const token = await authService.login({ 
        email: finalEmail, 
        password: finalPassword 
    });

    if (!token) throw new Error(`No token received for ${finalEmail}`);
    return token;
};

export const loginAdmin = async (app: INestApplication): Promise<string> => {
    return login(
        app, 
        process.env.SEED_ADMIN_EMAIL, 
        process.env.SEED_ADMIN_PASSWORD
    );
};