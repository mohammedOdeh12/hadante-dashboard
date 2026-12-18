import { api } from "@/lib/api/client";
import type {
  ChildInvoice,
  CreateInvoiceInput,
  ID,
  InvoiceFilters,
  InvoiceStatus,
  PaymentMethod,
  UpdateInvoiceInput,
} from "@/types";

const CANDIDATE_ENDPOINTS = ["/nursery/invoices", "/nursery/child-invoices"];
let resolvedEndpoint = CANDIDATE_ENDPOINTS[0];

interface BackendInvoiceChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

interface BackendChildInvoice {
  id: number | string;
  invoiceNumber?: string;
  title?: string;
  amount?: number | string;
  dueDate?: string | Date | null;
  status?: InvoiceStatus;
  paymentMethod?: PaymentMethod | null;
  paidAt?: string | Date | null;
  notes?: string | null;
  child?: BackendInvoiceChild | null;
  createdAt?: string;
  updatedAt?: string;
}

function extractList(payload: unknown): BackendChildInvoice[] {
  if (Array.isArray(payload)) return payload as BackendChildInvoice[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "invoices", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        return obj[key] as BackendChildInvoice[];
      }
    }
  }
  return [];
}

function extractSingle(payload: unknown): BackendChildInvoice {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.data && typeof obj.data === "object") {
      return obj.data as BackendChildInvoice;
    }
    if (obj.invoice && typeof obj.invoice === "object") {
      return obj.invoice as BackendChildInvoice;
    }
  }
  return payload as BackendChildInvoice;
}

function mapInvoice(raw: BackendChildInvoice): ChildInvoice {
  const firstName = raw.child?.firstName ?? "";
  const lastName = raw.child?.lastName ?? "";
  const childName =
    `${firstName} ${lastName}`.trim() ||
    raw.child?.name ||
    (raw.child?.id != null ? `#${raw.child.id}` : "—");

  const parsedAmount = Number(raw.amount ?? 0);

  return {
    id: String(raw.id),
    invoiceNumber: raw.invoiceNumber ?? "",
    title: raw.title ?? "",
    amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
    dueDate: raw.dueDate ? String(raw.dueDate).slice(0, 10) : "",
    status: raw.status ?? "pending",
    paymentMethod: raw.paymentMethod ?? null,
    paidAt: raw.paidAt ? String(raw.paidAt) : null,
    notes: raw.notes ?? "",
    child: {
      id: raw.child?.id != null ? String(raw.child.id) : "",
      firstName,
      lastName,
      name: childName,
    },
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesSearch(invoice: ChildInvoice, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${invoice.invoiceNumber} ${invoice.title} ${invoice.child.name} ${invoice.notes}`.toLowerCase();
  return haystack.includes(q);
}

async function getFromAvailableEndpoint(queryString: string): Promise<unknown> {
  const ordered = [
    resolvedEndpoint,
    ...CANDIDATE_ENDPOINTS.filter((ep) => ep !== resolvedEndpoint),
  ];

  let lastError: unknown;
  for (const base of ordered) {
    try {
      const res = await api.get<unknown>(`${base}${queryString}`);
      resolvedEndpoint = base;
      return res;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export const invoicesService = {
  async list(filters: InvoiceFilters = {}): Promise<ChildInvoice[]> {

    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.childId) params.set("childId", String(filters.childId));
    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await getFromAvailableEndpoint(qs);
    return extractList(res)
      .map(mapInvoice)
      .filter((inv) => matchesSearch(inv, filters.search));
  },

  async getByChild(childId: ID): Promise<ChildInvoice[]> {
    const res = await api.get<unknown>(`${resolvedEndpoint}/child/${childId}`);
    return extractList(res).map(mapInvoice);
  },

  async getById(id: ID): Promise<ChildInvoice> {
    const res = await api.get<unknown>(`${resolvedEndpoint}/${id}`);
    return mapInvoice(extractSingle(res));
  },

  async create(input: CreateInvoiceInput): Promise<ChildInvoice> {
    const res = await api.post<unknown>(resolvedEndpoint, {
      childId: Number(input.childId),
      title: input.title.trim(),
      amount: Number(input.amount),
      dueDate: input.dueDate,
      invoiceNumber: input.invoiceNumber?.trim() || undefined,
      status: input.status || "pending",
      paymentMethod: input.paymentMethod || undefined,
      notes: input.notes?.trim() || undefined,
    });
    return mapInvoice(extractSingle(res));
  },

  async update(id: ID, input: UpdateInvoiceInput): Promise<ChildInvoice> {
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.amount !== undefined) payload.amount = Number(input.amount);
    if (input.dueDate !== undefined) payload.dueDate = input.dueDate;
    if (input.status !== undefined) payload.status = input.status;
    if (input.paymentMethod !== undefined) {
      payload.paymentMethod = input.paymentMethod;
    }
    if (input.notes !== undefined) payload.notes = input.notes.trim();

    const res = await api.put<unknown>(`${resolvedEndpoint}/${id}`, payload);
    return mapInvoice(extractSingle(res));
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${resolvedEndpoint}/${id}`);
  },
};
