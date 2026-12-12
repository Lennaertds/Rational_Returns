// src/events/events.gateway.ts
//
// Gedeelde WebSocket gateway voor alle real-time platform events.
// Één centrale gateway voorkomt meerdere Socket.IO servers op dezelfde poort.
// Geïmporteerd via EventsModule in elke module die events moet pushën.
//
// Geëmitte events:
//   stockPriceUpdate     — real-time koerswijziging (elke 2s)
//   reasoningLogCreated  — nieuwe AI bot-beslissing beschikbaar
//   shockDetected        — nieuwe marktschok gedetecteerd
//   notification         — algemene gebruikersnotificatie

import {
    WebSocketGateway,
    WebSocketServer,
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ReasoningLogResponseDto } from '../reasoning/reasoning.dto';
import { ShockEventResponseDto } from '../shock-events/shock-events.dto';

@WebSocketGateway({
    cors: {
        origin: '*',
        methods: ['GET', 'POST'],
        credentials: true,
    },
    transports: ['websocket', 'polling'],
})
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() server: Server;
    private readonly logger = new Logger(EventsGateway.name);

    afterInit(_server: Server) {
        this.logger.log('WebSocket Server geïnitialiseerd');
    }

    handleConnection(client: Socket) {
        this.logger.log(`Client verbonden: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client verbroken: ${client.id}`);
    }

    // ── Koersprijsupdates (elke 2s via StockService) ───────────────────────────
    emitStockPriceUpdate(updates: { ticker: string; newPrice: number; timestamp: string }[]) {
        this.server.emit('stockPriceUpdate', updates);
    }

    // ── AI Reasoning log beschikbaar ────────────────────────────────────────────
    emitReasoningLogCreated(log: ReasoningLogResponseDto) {
        this.server.emit('reasoningLogCreated', log);
    }

    // ── Marktschok gedetecteerd ─────────────────────────────────────────────────
    emitShockDetected(event: ShockEventResponseDto) {
        this.server.emit('shockDetected', event);
    }

    // ── Algemene gebruikersnotificatie ──────────────────────────────────────────
    emitNotification(notification: { userId: number; type: string; title: string; message: string }) {
        this.server.emit('notification', notification);
    }
}
