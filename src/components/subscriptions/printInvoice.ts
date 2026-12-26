import type { ChildInvoice, InvoiceStatus, PaymentMethod } from "@/types";

const NURSERY_INFO = {
  nameAr: "حضانتي",
  nameEn: "Hadante Nursery",
  subtitleAr: "قسم الحسابات والاشتراكات",
  subtitleEn: "Billing & Subscriptions",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getStatusMeta(status: InvoiceStatus, isArabic: boolean) {
  switch (status) {
    case "paid":
      return {
        label: isArabic ? "مدفوعة" : "Paid",
        bg: "#ecfdf5",
        color: "#047857",
        border: "#a7f3d0",
      };
    case "overdue":
      return {
        label: isArabic ? "متأخرة السداد" : "Overdue",
        bg: "#fef2f2",
        color: "#b91c1c",
        border: "#fecaca",
      };
    case "cancelled":
      return {
        label: isArabic ? "ملغاة" : "Cancelled",
        bg: "#f1f5f9",
        color: "#475569",
        border: "#cbd5e1",
      };
    default:
      return {
        label: isArabic ? "قيد الانتظار" : "Pending",
        bg: "#fffbeb",
        color: "#b45309",
        border: "#fde68a",
      };
  }
}

function getPaymentMethodLabel(
  method: PaymentMethod | null,
  isArabic: boolean
): string {
  switch (method) {
    case "cash":
      return isArabic ? "نقداً" : "Cash";
    case "cliq":
      return "CliQ";
    case "card":
      return isArabic ? "بطاقة" : "Card";
    case "bank_transfer":
      return isArabic ? "تحويل بنكي" : "Bank Transfer";
    case "other":
      return isArabic ? "أخرى" : "Other";
    default:
      return isArabic ? "غير محدد بعد" : "Not specified";
  }
}

export function printInvoice(invoice: ChildInvoice, isArabic: boolean): void {
  const dir = isArabic ? "rtl" : "ltr";
  const lang = isArabic ? "ar" : "en";
  const status = getStatusMeta(invoice.status, isArabic);
  const amountFormatted = Number(invoice.amount || 0).toFixed(2);
  const printDate = new Intl.DateTimeFormat(
    isArabic ? "ar-JO-u-nu-latn" : "en-GB",
    {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).format(new Date());

  const docTitle =
    invoice.status === "paid"
      ? isArabic
        ? "إيصال دفع"
        : "PAYMENT RECEIPT"
      : isArabic
        ? "فاتورة مالية"
        : "INVOICE";

  const totalLabel =
    invoice.status === "paid"
      ? isArabic
        ? "إجمالي المبلغ المدفوع"
        : "Total Paid"
      : invoice.status === "cancelled"
        ? isArabic
          ? "قيمة الفاتورة (ملغاة)"
          : "Invoice Amount (Cancelled)"
        : isArabic
          ? "الإجمالي المستحق"
          : "Total Due";

  const safeInvoiceNo = escapeHtml(invoice.invoiceNumber);
  const safeChildName = escapeHtml(invoice.child.name);
  const safeTitle = escapeHtml(invoice.title);
  const safeDueDate = escapeHtml(invoice.dueDate);
  const safeMethod = escapeHtml(
    getPaymentMethodLabel(invoice.paymentMethod, isArabic)
  );
  const safeNurseryName = escapeHtml(
    isArabic ? NURSERY_INFO.nameAr : NURSERY_INFO.nameEn
  );
  const safeNurserySubtitle = escapeHtml(
    isArabic ? NURSERY_INFO.subtitleAr : NURSERY_INFO.subtitleEn
  );

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <title>Invoice-${safeInvoiceNo}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      font-family: "IBM Plex Sans Arabic", "Cairo", "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 14px;
      line-height: 1.6;
    }

    .sheet {
      max-width: 780px;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      overflow: hidden;
    }

    .header {
      background: #0f172a;
      color: #ffffff;
      padding: 28px 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
    }

    .brand h1 {
      font-size: 24px;
      font-weight: 700;
      margin-bottom: 4px;
    }

    .brand p {
      font-size: 13px;
      color: #cbd5e1;
    }

    .doc-meta {
      text-align: end;
    }

    .doc-type {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.4px;
    }

    .invoice-no {
      margin-top: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      color: #e2e8f0;
      direction: ltr;
      unicode-bidi: isolate;
    }

    .status-pill {
      display: inline-block;
      margin-top: 10px;
      padding: 4px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: ${status.bg};
      color: ${status.color};
      border: 1px solid ${status.border};
    }

    .content {
      padding: 28px 32px 32px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 26px;
    }

    .info-box {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 10px;
      padding: 16px 18px;
    }

    .info-box h2 {
      font-size: 12px;
      color: #64748b;
      font-weight: 700;
      margin-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 6px;
      font-size: 13px;
    }

    .info-row:last-child {
      margin-bottom: 0;
    }

    .info-label {
      color: #64748b;
    }

    .info-value {
      font-weight: 700;
      color: #0f172a;
    }

    .ltr {
      direction: ltr;
      unicode-bidi: isolate;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 22px;
    }

    thead th {
      background: #f1f5f9;
      color: #334155;
      font-size: 13px;
      font-weight: 700;
      padding: 12px 14px;
      text-align: start;
      border-top: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
    }

    thead th.num,
    tbody td.num {
      text-align: end;
      white-space: nowrap;
    }

    tbody td {
      padding: 16px 14px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      font-size: 14px;
    }

    .item-title {
      font-weight: 700;
      color: #0f172a;
    }

    .summary-wrap {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 34px;
    }

    .summary-box {
      width: 320px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 11px 16px;
      font-size: 13px;
      border-bottom: 1px solid #e2e8f0;
    }

    .summary-total {
      background: #f1f5f9;
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      border-bottom: none;
    }

    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 36px;
      margin-top: 30px;
      padding-top: 22px;
      border-top: 1px dashed #cbd5e1;
    }

    .sig-box {
      text-align: center;
    }

    .sig-line {
      height: 44px;
      border-bottom: 1px solid #64748b;
      margin-bottom: 8px;
    }

    .sig-label {
      font-size: 12px;
      color: #475569;
      font-weight: 600;
    }

    .footer {
      margin-top: 26px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #64748b;
    }

    .note {
      margin-top: 10px;
      text-align: center;
      font-size: 12px;
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <h1>${safeNurseryName}</h1>
        <p>${safeNurserySubtitle}</p>
      </div>
      <div class="doc-meta">
        <div class="doc-type">${docTitle}</div>
        <div class="invoice-no">#${safeInvoiceNo}</div>
        <span class="status-pill">${status.label}</span>
      </div>
    </div>

    <div class="content">
      <div class="info-grid">
        <div class="info-box">
          <h2>${isArabic ? "بيانات الطفل" : "BILLED TO"}</h2>
          <div class="info-row">
            <span class="info-label">${isArabic ? "اسم الطفل" : "Child Name"}</span>
            <span class="info-value">${safeChildName}</span>
          </div>
          <div class="info-row">
            <span class="info-label">${isArabic ? "رقم الفاتورة" : "Invoice #"}</span>
            <span class="info-value ltr">${safeInvoiceNo}</span>
          </div>
        </div>

        <div class="info-box">
          <h2>${isArabic ? "تفاصيل السداد والاستحقاق" : "INVOICE DETAILS"}</h2>
          <div class="info-row">
            <span class="info-label">${isArabic ? "تاريخ الاستحقاق" : "Due Date"}</span>
            <span class="info-value ltr">${safeDueDate}</span>
          </div>
          <div class="info-row">
            <span class="info-label">${isArabic ? "طريقة الدفع" : "Payment Method"}</span>
            <span class="info-value">${safeMethod}</span>
          </div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 56px;">#</th>
            <th>${isArabic ? "البيان / الوصف" : "Description"}</th>
            <th style="width: 150px;">${isArabic ? "تاريخ الاستحقاق" : "Due Date"}</th>
            <th class="num" style="width: 145px;">${isArabic ? "المبلغ" : "Amount"}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>
              <div class="item-title">${safeTitle}</div>
            </td>
            <td class="ltr">${safeDueDate}</td>
            <td class="num ltr"><strong>${amountFormatted} JOD</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="summary-wrap">
        <div class="summary-box">
          <div class="summary-row">
            <span>${isArabic ? "المجموع الفرعي" : "Subtotal"}</span>
            <span class="ltr">${amountFormatted} JOD</span>
          </div>
          <div class="summary-row">
            <span>${isArabic ? "الحالة" : "Status"}</span>
            <span>${status.label}</span>
          </div>
          <div class="summary-total">
            <span>${totalLabel}</span>
            <span class="ltr">${amountFormatted} JOD</span>
          </div>
        </div>
      </div>

      <div class="signatures">
        <div class="sig-box">
          <div class="sig-line"></div>
          <div class="sig-label">${isArabic ? "توقيع الإدارة / الختم" : "Authorized Signature / Stamp"}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line"></div>
          <div class="sig-label">${isArabic ? "توقيع ولي الأمر / المستلم" : "Parent / Recipient Signature"}</div>
        </div>
      </div>

      <div class="note">
        ${isArabic ? "شكراً لتعاونكم وثقتكم بنا" : "Thank you for your trust and cooperation"}
      </div>

      <div class="footer">
        <span>${isArabic ? "تاريخ الطباعة:" : "Printed on:"} <span class="ltr">${printDate}</span></span>
        <span class="ltr">${safeInvoiceNo}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";

  const originalTitle = document.title;
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.title = originalTitle;
    iframe.remove();
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }

    document.title = `Invoice-${invoice.invoiceNumber}`;
    win.addEventListener("afterprint", cleanup, { once: true });

    setTimeout(() => {
      win.focus();
      win.print();
    }, 100);

    setTimeout(cleanup, 60_000);
  };

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}
