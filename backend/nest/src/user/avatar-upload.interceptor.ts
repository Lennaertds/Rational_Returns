// src/user/avatar-upload.interceptor.ts
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

export const AvatarUploadInterceptor = FileInterceptor('file', {
    storage: diskStorage({
        destination: './uploads/avatars',
        filename: (_req, file, cb) => {
            const idParam = (_req as any).params?.id ?? 'unknown';
            const uniqueSuffix = Date.now();
            cb(null, `user-${idParam}-${uniqueSuffix}${extname(file.originalname)}`);
        },
    }),
});
