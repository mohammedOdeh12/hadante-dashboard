// "use client";

// import { Check, Clock, X, type LucideIcon } from "lucide-react";
// import { useLanguage } from "@/i18n/LanguageProvider";
// import { formatDate, formatNumber } from "@/i18n/format";
// import type { ID, Subscription, SubscriptionStatus } from "@/types";

// // Colors + icon for each status badge.
// const statusStyles: Record<SubscriptionStatus, { className: string; icon: LucideIcon }> = {
//   active: { className: "bg-primary-soft text-primary", icon: Check },
//   expiring: { className: "bg-orange-50 text-stat-orange", icon: Clock },
//   expired: { className: "bg-red-50 text-absent", icon: X },
//   pending: { className: "bg-blue-50 text-stat-blue", icon: Clock },
// };

// interface SubscriptionsTableProps {
//   items: Subscription[];
//   confirmingId: ID | null; // the row whose payment is being confirmed right now
//   onConfirmPayment: (subscription: Subscription) => void;
// }

// export function SubscriptionsTable({ items, confirmingId, onConfirmPayment }: SubscriptionsTableProps) {
//   const { t, lang } = useLanguage();
//   const s = t.subscriptions;

//   return (
//     <div className="overflow-x-auto">
//       <table className="w-full min-w-[960px] text-start whitespace-nowrap">
//         <thead className="bg-page text-sm text-muted">
//           <tr>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.invoice}</th>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.child}</th>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.plan}</th>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.amount}</th>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.period}</th>
//             <th className="px-6 py-4 text-start font-semibold">{s.columns.status}</th>
//             <th className="px-6 py-4 text-end font-semibold">{s.columns.actions}</th>
//           </tr>
//         </thead>
//         <tbody className="divide-y divide-line">
//           {items.map((sub) => {
//             const style = statusStyles[sub.status];
//             const StatusIcon = style.icon;
//             const confirming = confirmingId === sub.id;
//             return (
//               <tr key={sub.id} className="transition-colors hover:bg-page/60">
//                 <td className="px-6 py-4 font-mono text-sm text-muted">
//                   <span dir="ltr">{sub.invoiceNumber}</span>
//                 </td>

//                 <td className="px-6 py-4">
//                   <p className="font-bold">{sub.child.name}</p>
//                   <p className="text-sm text-muted">{sub.parent.name}</p>
//                 </td>

//                 <td className="px-6 py-4">{s.plans[sub.plan]}</td>

//                 <td className="px-6 py-4 font-bold text-primary">
//                   {formatNumber(sub.amount, lang)} {s.currency}
//                 </td>

//                 <td className="px-6 py-4 text-sm text-muted">
//                   <p>
//                     {s.from} {formatDate(sub.startDate)}
//                   </p>
//                   <p>
//                     {s.to} {formatDate(sub.endDate)}
//                   </p>
//                 </td>

//                 <td className="px-6 py-4">
//                   <span
//                     className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-sm font-semibold ${style.className}`}
//                   >
//                     <StatusIcon className="size-4" />
//                     {s.status[sub.status]}
//                   </span>
//                 </td>

//                 <td className="px-6 py-4 text-end">
//                   {sub.status === "pending" ? (
//                     <button
//                       type="button"
//                       onClick={() => onConfirmPayment(sub)}
//                       disabled={confirmingId !== null}
//                       className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
//                     >
//                       {confirming ? s.confirming : s.confirmPayment}
//                     </button>
//                   ) : (
//                     // The details page is not built yet, so this is disabled for now
//                     <button
//                       type="button"
//                       disabled
//                       title={s.comingSoon}
//                       className="cursor-not-allowed text-sm text-muted underline underline-offset-4"
//                     >
//                       {s.viewDetails}
//                     </button>
//                   )}
//                 </td>
//               </tr>
//             );
//           })}
//         </tbody>
//       </table>
//     </div>
//   );
// }