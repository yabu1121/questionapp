export function untilDeadline(deadline: string, now = Date.now()): string {
  const diff = new Date(deadline).getTime() - now;
  if (diff <= 0) return '締切済み';
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'まもなく締切';
  if (hours < 24) return `あと${hours}時間`;
  return `あと${Math.floor(hours / 24)}日`;
}

export function isClosed(deadline: string, status: string): boolean {
  return status === 'closed' || new Date(deadline).getTime() <= Date.now();
}
