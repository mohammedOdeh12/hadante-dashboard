import type { ID } from "./index";

export type InvoiceStatus = "pending" | "paid" | "overdue" | "cancelled";

export type PaymentMethod =
  | "cash"
  | "card"
  | "bank_transfer"
  | "cliq"
  | "other";

export interface InvoiceChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
}

export interface ChildInvoice {
  id: ID;
  invoiceNumber: string;
  title: string;
  amount: number;
  dueDate: string;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod | null;
  paidAt: string | null;
  notes: string;
  child: InvoiceChildSummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateInvoiceInput {
  childId: ID;
  title: string;
  amount: number;
  dueDate: string;
  invoiceNumber?: string;
  status?: InvoiceStatus;
  paymentMethod?: PaymentMethod | null;
  notes?: string;
}

export interface UpdateInvoiceInput {
  title?: string;
  amount?: number;
  dueDate?: string;
  status?: InvoiceStatus;
  paymentMethod?: PaymentMethod | null;
  notes?: string;
}

export interface InvoiceFilters {
  search?: string;
  status?: InvoiceStatus;
  childId?: ID;
}
