// src/events/events.module.ts
//
// Geëxporteerd zodat andere modules EventsGateway kunnen injecteren.
// Gebruik: importeer EventsModule in de module die events wil pushën.

import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';

@Module({
    providers: [EventsGateway],
    exports: [EventsGateway],
})
export class EventsModule {}
