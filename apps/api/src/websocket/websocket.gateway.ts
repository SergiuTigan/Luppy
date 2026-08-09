import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import * as fs from 'fs';
import { Server, Socket } from 'socket.io';

import { JwtPayload } from '@/modules/auth/decorators/current-user.decorator';

/**
 * Generic authenticated Socket.IO gateway on the `/ws` namespace.
 *
 * On connect, the JWT (handshake.auth.token or ?token=) is verified with the
 * RS256 public key. Authenticated clients join two rooms:
 *   - `user:{userId}` — targeted, per-user messages
 *   - `role:{roleSlug}` — broadcast to everyone with a given role
 *
 * Emit through `WebsocketService.emit(event, room, payload)`; never touch the
 * server from feature services directly.
 */
@WebSocketGateway({
  namespace: '/ws',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class WebsocketGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebsocketGateway.name);
  private readonly publicKey: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    const publicKeyPath = this.configService.getOrThrow<string>('JWT_PUBLIC_KEY_PATH');
    this.publicKey = fs.readFileSync(publicKeyPath, 'utf8');
  }

  afterInit(): void {
    this.logger.log('WebSocket gateway initialized on /ws');
  }

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Client ${client.id} rejected: no authentication token provided`);
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        publicKey: this.publicKey,
        algorithms: ['RS256'],
      });

      client.data.user = payload;

      await client.join(`user:${payload.userId}`);
      if (payload.role) {
        await client.join(`role:${payload.role}`);
      }

      this.logger.log(
        `Client connected: ${client.id} | user=${payload.userId} role=${payload.role}`,
      );
    } catch (error) {
      this.logger.warn(`Client ${client.id} rejected: invalid token — ${(error as Error).message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const user: JwtPayload | undefined = client.data?.user;
    this.logger.log(`Client disconnected: ${client.id} | user=${user?.userId ?? 'unknown'}`);
  }

  /**
   * Emit an arbitrary event to a room (e.g. `user:<id>` or `role:<slug>`), or
   * to all connected clients when `room` is omitted.
   */
  emit(event: string, payload: unknown, room?: string): void {
    if (room) {
      this.server.to(room).emit(event, payload);
    } else {
      this.server.emit(event, payload);
    }
    this.logger.debug(`emitted "${event}"${room ? ` to ${room}` : ' (broadcast)'}`);
  }

  private extractToken(client: Socket): string | undefined {
    // Prefer handshake.auth.token (Socket.IO v3+ recommended).
    const authToken = client.handshake?.auth?.token as string | undefined;
    if (authToken) return authToken;

    // Fallback to query parameter.
    const queryToken = client.handshake?.query?.token as string | undefined;
    return queryToken || undefined;
  }
}
