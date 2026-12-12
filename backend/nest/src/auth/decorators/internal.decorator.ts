import { SetMetadata, applyDecorators } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';

export const IS_INTERNAL_KEY = 'isInternal';

/**
 * Markeert een endpoint als intern: enkel aanroepbaar met de X-Internal-Api-Key header.
 * Bedoeld voor endpoints die uitsluitend door de FastAPI AI-engine gebruikt worden.
 */
export const InternalOnly = () =>
    applyDecorators(
        SetMetadata(IS_INTERNAL_KEY, true),
        ApiSecurity('X-Internal-Api-Key'),
    );
