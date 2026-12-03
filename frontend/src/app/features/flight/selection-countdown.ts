/** Segundos restantes de la selección según el reloj del servidor (D-66). El servidor decide la expiración. */
export function remainingSeconds(expiresAt: string, serverTime: string, receivedAt: number, now: number): number {
  const serverNow = Date.parse(serverTime) + (now - receivedAt);
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - serverNow) / 1000));
}

export function formatRemaining(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Texto para la región `status`: solo cambia a 1:00 y a 0:30, así que se anuncia dos veces. */
export function countdownAnnouncement(seconds: number): string {
  if (seconds <= 0 || seconds > 60) return '';
  return seconds > 30
    ? 'Queda 1 minuto para confirmar tu reserva.'
    : 'Quedan 30 segundos para confirmar tu reserva.';
}
