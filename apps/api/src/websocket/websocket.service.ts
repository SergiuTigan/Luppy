import { Injectable } from '@nestjs/common';

import { WebsocketGateway } from './websocket.gateway';

/**
 * Inject this into feature services to push realtime events. Keep all gateway
 * access behind this service so emit call-sites stay decoupled from Socket.IO.
 */
@Injectable()
export class WebsocketService {
  constructor(private readonly gateway: WebsocketGateway) {}

  /**
   * Emit an event with a payload.
   * @param event   event name clients listen on
   * @param payload arbitrary serialisable payload
   * @param room    optional target room (e.g. `user:<id>`, `role:<slug>`).
   *                Omit to broadcast to all connected clients.
   */
  emit(event: string, payload: unknown, room?: string): void {
    this.gateway.emit(event, payload, room);
  }

  /** Convenience: emit to a single user's room. */
  emitToUser(userId: string, event: string, payload: unknown): void {
    this.gateway.emit(event, payload, `user:${userId}`);
  }

  /** Convenience: emit to everyone with a given role slug. */
  emitToRole(roleSlug: string, event: string, payload: unknown): void {
    this.gateway.emit(event, payload, `role:${roleSlug}`);
  }
}
