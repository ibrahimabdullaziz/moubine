/** The text key for one ledger line, so the history reads "Réservation : −60 minutes, séance du 12 mars". */
export type HistoryKey =
  | 'purchase'
  | 'booking'
  | 'cancel_refund'
  | 'expiry'
  | 'adjustment_plus'
  | 'adjustment_minus'
  | 'order_refund'

export function historyKey(line: {
  reason: 'purchase' | 'booking' | 'cancel_refund' | 'expiry' | 'adjustment' | 'order_refund'
  deltaMinutes: number
}): HistoryKey {
  if (line.reason === 'adjustment')
    return line.deltaMinutes > 0 ? 'adjustment_plus' : 'adjustment_minus'
  return line.reason
}
