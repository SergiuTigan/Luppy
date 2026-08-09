import Foundation
import SocketIO
import Observation

/// Manages the Socket.IO connection for real-time updates.
/// Connects to the `/ws` namespace with a JWT auth handshake.
///
/// GENERIC event registry: there are no domain events baked in. Register a
/// handler for any server event name with `on(_:handler:)`; the raw JSON
/// payload (`[String: Any]`) is delivered to your callback. Decode it into your
/// own event type inside the handler (or add typed convenience wrappers per
/// feature). Join/leave rooms with `joinRoom(_:)` / `leaveRoom(_:)`.
@Observable
final class WebSocketManager {
    static let shared = WebSocketManager()

    var isConnected = false

    /// Rooms to auto-join on (re)connect. Populate before calling `connect()`,
    /// or join ad-hoc with `joinRoom(_:)`.
    var autoJoinRooms: [String] = []

    private var manager: SocketManager?
    private var socket: SocketIOClient?

    /// event name → handlers. `@ObservationIgnored` so registering a handler
    /// doesn't churn observers.
    @ObservationIgnored
    private var handlers: [String: [([String: Any]) -> Void]] = [:]

    private init() {}

    // MARK: - Connect

    func connect() {
        guard let token = KeychainService.shared.accessToken else { return }

        let url = URL(string: AppConfig.baseURL)!
        manager = SocketManager(socketURL: url, config: [
            .log(false),
            .forceWebsockets(true),
            .connectParams(["token": token]),
            .path("/ws/socket.io"),
        ])

        socket = manager?.socket(forNamespace: "/ws")

        setupLifecycleHandlers()
        rebindEventHandlers()
        socket?.connect()
    }

    // MARK: - Disconnect

    func disconnect() {
        socket?.disconnect()
        socket = nil
        manager = nil
        isConnected = false
    }

    /// Reconnect, e.g. after a token refresh.
    func reconnect() {
        disconnect()
        connect()
    }

    // MARK: - Rooms

    func joinRoom(_ room: String) {
        socket?.emit("join", room)
    }

    func leaveRoom(_ room: String) {
        socket?.emit("leave", room)
    }

    // MARK: - Event registry

    /// Register a handler for a server event. The raw JSON payload is passed
    /// through; decode it into your own type inside the closure. Multiple
    /// handlers per event are supported. Safe to call before `connect()`.
    func on(_ event: String, handler: @escaping ([String: Any]) -> Void) {
        handlers[event, default: []].append(handler)
        bind(event)
    }

    /// Remove all handlers for an event.
    func off(_ event: String) {
        handlers[event] = nil
        socket?.off(event)
    }

    /// Convenience: decode the payload into a `Decodable` type via the shared
    /// API decoder before delivering it.
    func on<T: Decodable>(_ event: String, as type: T.Type, handler: @escaping (T) -> Void) {
        on(event) { dict in
            guard let data = try? JSONSerialization.data(withJSONObject: dict),
                  let decoded = try? APIClient.makeDecoder().decode(T.self, from: data) else { return }
            handler(decoded)
        }
    }

    // MARK: - Private

    private func setupLifecycleHandlers() {
        socket?.on(clientEvent: .connect) { [weak self] _, _ in
            guard let self else { return }
            self.isConnected = true
            for room in self.autoJoinRooms {
                self.joinRoom(room)
            }
        }

        socket?.on(clientEvent: .disconnect) { [weak self] _, _ in
            self?.isConnected = false
        }
    }

    /// Re-attach every registered event after a (re)connect builds a new socket.
    private func rebindEventHandlers() {
        for event in handlers.keys {
            bind(event)
        }
    }

    private func bind(_ event: String) {
        socket?.off(event)
        socket?.on(event) { [weak self] data, _ in
            guard let self,
                  let dict = data.first as? [String: Any] else { return }
            for handler in self.handlers[event] ?? [] {
                handler(dict)
            }
        }
    }
}
