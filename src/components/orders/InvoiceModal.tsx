import React from 'react';
import { Mail, Printer, X } from 'lucide-react';
import { Button } from '../ui';
import { useToast } from '../common/Toast';
import { useDB } from '../../hooks/useDB';
import { fmtDateTime, money } from '../../lib/utils';
import { Order } from '../../types';

export default function InvoiceModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const db = useDB();
  const toast = useToast();
  const s = db.settings;
  const customer = order.customerId ? db.customers.find(c => c.id === order.customerId) : null;
  const table = order.tableId ? db.tables.find(t => t.id === order.tableId) : null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label="Invoice" className="relative flex max-h-[92vh] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 no-print dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">Invoice {order.invoiceNo}</h3>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / PDF</Button>
            <Button size="sm" variant="ghost" onClick={() => toast.push('Invoice ' + (order.invoiceNo || '') + ' emailed to customer.', 'info')}><Mail className="h-4 w-4" /></Button>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="print-area overflow-y-auto px-6 py-5 text-sm text-slate-700 dark:text-slate-200">
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl text-white">🍽️</div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{s.restaurantName}</h2>
            <p className="text-xs text-slate-400">{s.address} - {s.phone}</p>
          </div>
          <div className="my-4 border-t border-dashed border-slate-300 dark:border-slate-700" />
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Invoice #</span><span className="font-semibold">{order.invoiceNo}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Order #</span><span className="font-semibold">{order.number}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Date</span><span>{fmtDateTime(order.completedAt || order.createdAt)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Type</span><span className="capitalize">{order.type}{table ? ' - ' + table.name : ''}</span></div>
            {customer && <div className="flex justify-between"><span className="text-slate-400">Customer</span><span>{customer.name}</span></div>}
            {order.delivery && <div className="flex justify-between"><span className="text-slate-400">Deliver to</span><span>{order.delivery.name} - {order.delivery.phone}</span></div>}
          </div>
          <div className="my-4 border-t border-dashed border-slate-300 dark:border-slate-700" />
          <table className="w-full text-xs">
            <thead><tr className="text-left text-slate-400"><th className="pb-1.5 font-medium">Item</th><th className="pb-1.5 text-center font-medium">Qty</th><th className="pb-1.5 text-right font-medium">Amount</th></tr></thead>
            <tbody>
              {order.items.map(it => (
                <tr key={it.id} className="align-top">
                  <td className="py-1 pr-2">
                    <span className="font-medium">{it.name}</span>
                    {it.mods.map((m, i) => <span key={i} className="block text-[10px] text-slate-400">+ {m.name}{m.price > 0 ? ' (' + money(m.price, s.currency) + ')' : ''}</span>)}
                  </td>
                  <td className="py-1 text-center">{it.qty}</td>
                  <td className="py-1 text-right">{money((it.price + it.mods.reduce((a, m) => a + m.price, 0)) * it.qty, s.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="my-4 border-t border-dashed border-slate-300 dark:border-slate-700" />
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(order.subtotal, s.currency)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount{order.discountCode ? ' (' + order.discountCode + ')' : ''}</span><span>-{money(order.discount, s.currency)}</span></div>}
            <div className="flex justify-between"><span>Service Charge</span><span>{money(order.serviceCharge, s.currency)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>{money(order.tax, s.currency)}</span></div>
            {order.deliveryFee > 0 && <div className="flex justify-between"><span>Delivery Fee</span><span>{money(order.deliveryFee, s.currency)}</span></div>}
            {order.tip > 0 && <div className="flex justify-between"><span>Tip</span><span>{money(order.tip, s.currency)}</span></div>}
            <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-bold text-slate-900 dark:border-slate-600 dark:text-white"><span>Total</span><span>{money(order.total, s.currency)}</span></div>
            <div className="pt-1 text-slate-400">
              {order.payments.map((p, i) => <div key={i} className="flex justify-between capitalize"><span>Paid by {p.method}</span><span>{money(p.amount, s.currency)}</span></div>)}
            </div>
          </div>
          <p className="mt-5 text-center text-[11px] text-slate-400">Thank you for dining with us! Powered by DineFlow.</p>
        </div>
      </div>
    </div>
  );
}
