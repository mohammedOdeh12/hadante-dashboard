// import type { LucideIcon } from "lucide-react";

// interface SubscriptionStatCardProps {
//   label: string;
//   value: string;
//   icon: LucideIcon;
//   iconClass: string; // Tailwind classes for the icon box, e.g. "bg-primary-soft text-primary"
// }

// export function SubscriptionStatCard({ label, value, icon: Icon, iconClass }: SubscriptionStatCardProps) {
//   return (
//     <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
//       <div className="space-y-2">
//         <p className="text-sm font-semibold text-muted">{label}</p>
//         <p className="text-3xl font-bold">{value}</p>
//       </div>
//       <span className={`flex size-16 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}>
//         <Icon className="size-7" />
//       </span>
//     </div>
//   );
// }