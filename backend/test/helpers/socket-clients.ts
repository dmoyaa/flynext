import { io } from 'socket.io-client';

export async function connectTwoClients(baseUrl: string, tokens: [string?, string?] = []) {
  const sockets = [
    io(baseUrl, { auth: { token: tokens[0] }, forceNew: true, autoConnect: false, reconnection: false, timeout: 3000 }),
    io(baseUrl, { auth: { token: tokens[1] }, forceNew: true, autoConnect: false, reconnection: false, timeout: 3000 }),
  ] as const;
  const close = () => { sockets.forEach(socket => socket.disconnect()); };
  try {
    await Promise.all(sockets.map(socket => new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => {
        socket.off('connect', onConnect);
        reject(error);
      };
      const onConnect = () => {
        socket.off('connect_error', onError);
        resolve();
      };
      socket.once('connect', onConnect).once('connect_error', onError).connect();
    })));
    return { sockets, close };
  } catch (error) {
    close();
    throw error;
  }
}
