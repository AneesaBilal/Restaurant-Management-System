import React, { useMemo, useState } from 'react';
import { Banknote, CreditCard, Landmark, Smartphone } from 'lucide-react';
import { Badge, Button, Field, Input, Modal } from '../ui';
import { useToast } from '../common/Toast';
import { computeTotals, cx, money, round2 } from '../../lib/utils';
import { ordersService } from '../../services/orders.service';
import { useDB } from '../../hooks/useDB';
import { Order, Payment, PayMethod } from '../../types';

const METHODS: Array<{ key: PayMethod; label: string; icon: any }> = [
  { key: 'cash', label: 'Cash', icon: Banknote },
  { key: 'card', label: 'Card', icon: CreditCard },
  { key: 'bank', label: 'Bank Transfer', icon: Landmark },
  { key: 'online', label: 'Online', icon: Smartphone }
];

export default function PaymentModal({ order, onClose, onPaid }: { order: Order; onClose: () => void; onPaid: (o: Order) => void }) {
  const db = useDB();
  const toast = useToast();
  const [method, setMethod] = useState<PayMethod>('card');
  const [split, setSplit] = useState(false);
  const [cashAmt, setCashAmt] = useState('');
  const [cardAmt, setCardAmt] = useState('');
  const [tipPct, setTipPct] = useState(0);
  const [processing, setProcessing] = useState(false);

  const s = db.settings;
  const tip = round2(order.subtotal * tipPct / 100);
  const totals = useMemo(() => {
    const discount = db.discounts.find(d => d.code === order.discountCode) || null;
    return computeTotals(order.items, discount, s, order.type, tip);
  }, [db, order, s, tip]);

  const due = totals.total;
  const c1 = parseFloat(cashAmt) || 0;
  const c2 = parseFloat(cardAmt) || 0;
  const paidSum = split ? round2(c1 + c2) : due;
  const change = method === 'cash' && !split ? 0 : round2(paidSum - due);
  const covered = split ? paidSum + 0.001 >= due : true;

  const complete = () => {
    if (!covered) { toast.push('Payment does not cover the full amount yet.', 'error'); return; }
    setProcessing(true);
    let payments: Payment[];
    if (split) {
      payments = [];
      if (c1 > 0) payments.push({ method: 'cash', amount: round2(c1) });
      if (c2 > 0) payments.push({ method: 'card', amount: round2(c2) });
    } else {
      payments = [{ method, amount: due }];
    }
    const updated = ordersService.payOrder(order.id, payments, tip);
    setProcessing(false);
    if (updated) {
      toast.push('Payment completed for ' + updated.number + '. ' + (updated.status === 'out-for-delivery' ? 'Order is out for delivery.' : 'Inventory updated.'));
      onPaid(updated);
    } else {
      toast.push('Payment failed. Please try again.', 'error');
    }
  };

  return (
    <Modal open onClose={onClose} title={'Payment - ' + order.number} footer={
      <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={complete} loading={processing} disabled={!covered}>{covered ? 'Complete Payment - ' + money(due, s.currency) : 'Enter full amount'}</Button>
      </>
    }>
      <div className="space-y-4">
        <div className="rounded-xl bg-stone-50 p-4 text-sm dark:bg-slate-950/50">
          <div className="flex justify-between py-0.5 text-slate-500 dark:text-slate-400"><span>Subtotal</span><span>{money(order.subtotal, s.currency)}</span></div>
          {order.discount > 0 && <div className="flex justify-between py-0.5 text-emerald-600 dark:text-emerald-400"><span>Discount{order.discountCode ? ' (' + order.discountCode + ')' : ''}</span><span>-{money(order.discount, s.currency)}</span></div>}
          <div className="flex justify-between py-0.5 text-slate-500 dark:text-slate-400"><span>Service Charge</span><span>{money(order.serviceCharge, s.currency)}</span></div>
          <div className="flex justify-between py-0.5 text-slate-500 dark:text-slate-400"><span>Tax</span><span>{money(order.tax, s.currency)}</span></div>
          {order.deliveryFee > 0 && <div className="flex justify-between py-0.5 text-slate-500 dark:text-slate-400"><span>Delivery Fee</span><span>{money(order.deliveryFee, s.currency)}</span></div>}
          {tip > 0 && <div className="flex justify-between py-0.5 text-slate-500 dark:text-slate-400"><span>Tip ({tipPct}%)</span><span>{money(tip, s.currency)}</span></div>}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-800 dark:border-slate-700 dark:text-slate-100"><span>Grand Total</span><span>{money(due, s.currency)}</span></div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">Tip</p>
          <div className="flex gap-2">
            {[0, 5, 10, 15].map(p => (
              <button key={p} onClick={() => setTipPct(p)} className={cx('flex-1 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors', tipPct === p ? 'border-amber-600 bg-amber-600 text-white' : 'border-slate-300 text-slate-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800')}>{p === 0 ? 'No tip' : p + '%'}</button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Payment Method</p>
            <button onClick={() => setSplit(v => !v)} className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400">{split ? 'Single payment' : 'Split payment'}</button>
          </div>
          {!split ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {METHODS.map(m => (
                <button key={m.key} onClick={() => setMethod(m.key)} aria-pressed={method === m.key}
                  className={cx('flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-medium transition-colors', method === m.key ? 'border-amber-600 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'border-slate-300 text-slate-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800')}>
                  <m.icon className="h-5 w-5" />{m.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Cash amount"><Input type="number" min="0" step="0.01" value={cashAmt} onChange={e => setCashAmt(e.target.value)} placeholder="0.00" /></Field>
              <Field label="Card amount"><Input type="number" min="0" step="0.01" value={cardAmt} onChange={e => setCardAmt(e.target.value)} placeholder="0.00" /></Field>
              <div className="col-span-2 flex items-center gap-2 text-sm">
                <Badge tone={covered ? 'green' : 'amber'}>{covered ? 'Fully covered' : 'Remaining ' + money(Math.max(0, round2(due - paidSum)), s.currency)}</Badge>
                {change > 0 && <span className="text-slate-500 dark:text-slate-400">Over by {money(change, s.currency)}</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
