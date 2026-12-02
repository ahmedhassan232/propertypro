// Integration adapters — interfaces + pending-config stubs.
// Keep all providers behind adapters. Never claim operational until credentials + e2e verified.

export type EmailPayload = { to: string; subject: string; html: string; text?: string };
export type SmsPayload = { to: string; body: string };
export type PaymentInit = { amount: number; currency: string; orderId: string; customer: { phone?: string; email?: string; name?: string } };

export interface EmailAdapter {
  name: string;
  isConfigured(): boolean;
  send(p: EmailPayload): Promise<{ id?: string }>;
}
export interface SmsAdapter {
  name: string;
  isConfigured(): boolean;
  send(p: SmsPayload): Promise<{ id?: string }>;
}
export interface PaymentAdapter {
  name: string;
  isConfigured(): boolean;
  initPayment(p: PaymentInit): Promise<{ redirectUrl?: string; reference: string }>;
  verifyWebhook(rawBody: string, signature: string): Promise<{ valid: boolean; reference?: string; amount?: number }>;
}

class ConsoleEmailAdapter implements EmailAdapter {
  name = "console";
  isConfigured() {
    return false;
  }
  async send(p: EmailPayload) {
    console.log("[email:pending-config]");
    const { db } = await import("@/db");
    const { emailLogs } = await import("@/db/schema");
    try {
      await db.insert(emailLogs).values({ to: p.to, subject: p.subject, template: "console", status: "pending_config" });
    } catch {}
    return {};
  }
}

class ConsoleSmsAdapter implements SmsAdapter {
  name = "console";
  isConfigured() {
    return false;
  }
  async send(p: SmsPayload) {
    console.log("[sms:pending-config]");
    return {};
  }
}

class PendingPaymentAdapter implements PaymentAdapter {
  constructor(public name: string) {}
  isConfigured() {
    // Require env credentials; until set, adapter reports pending configuration.
    if (this.name === "paymob") return !!(process.env.PAYMOB_API_KEY && process.env.PAYMOB_SECRET_KEY);
    if (this.name === "fawry") return !!(process.env.FAWRY_MERCHANT_CODE && process.env.FAWRY_SECURITY_KEY);
    return false;
  }
  async initPayment(p: PaymentInit) {
    if (!this.isConfigured()) throw new Error(`${this.name}_not_configured`);
    // Real implementation would call provider API server-side with idempotency key.
    return { reference: `${this.name}_${p.orderId}` };
  }
  async verifyWebhook(rawBody: string, signature: string) {
    if (!this.isConfigured()) return { valid: false };
    // HMAC verification placeholder — must be completed with provider docs before go-live.
    void rawBody;
    void signature;
    return { valid: false };
  }
}

export const emailAdapter: EmailAdapter = new ConsoleEmailAdapter();
export const smsAdapter: SmsAdapter = new ConsoleSmsAdapter();
export const whatsappAdapter: SmsAdapter = new ConsoleSmsAdapter();
export const paymobAdapter: PaymentAdapter = new PendingPaymentAdapter("paymob");
export const fawryAdapter: PaymentAdapter = new PendingPaymentAdapter("fawry");

export const INTEGRATION_STATUS = [
  { key: "email", name: "البريد الإلكتروني", configured: !!process.env.EMAIL_PROVIDER_API_KEY },
  { key: "sms", name: "الرسائل النصية", configured: !!process.env.SMS_PROVIDER_API_KEY },
  { key: "whatsapp", name: "واتساب أعمال", configured: !!process.env.WHATSAPP_ACCESS_TOKEN },
  { key: "paymob", name: "Paymob", configured: !!(process.env.PAYMOB_API_KEY && process.env.PAYMOB_SECRET_KEY) },
  { key: "fawry", name: "Fawry", configured: !!(process.env.FAWRY_MERCHANT_CODE && process.env.FAWRY_SECURITY_KEY) },
  { key: "storage", name: "تخزين الملفات", configured: !!process.env.STORAGE_ENDPOINT },
  { key: "redis", name: "Redis / Upstash", configured: !!process.env.UPSTASH_REDIS_REST_URL },
];
