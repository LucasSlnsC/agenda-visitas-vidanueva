import "server-only";
import { buildEmailJsTemplateParams, type EmailBooking, type TemplateParams } from "./emailjs-params";

const DEFAULT_ADMIN_NOTIFICATION_EMAIL = "njerez@vidanueva.cl";
const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

interface EmailJsConfig {
  serviceId: string;
  publicKey: string;
  privateKey: string;
  adminTemplateId: string;
  brokerTemplateId: string;
}

function getEmailJsConfig(): EmailJsConfig | null {
  const values = {
    serviceId: process.env.EMAILJS_SERVICE_ID,
    publicKey: process.env.EMAILJS_PUBLIC_KEY,
    privateKey: process.env.EMAILJS_PRIVATE_KEY,
    adminTemplateId: process.env.EMAILJS_ADMIN_TEMPLATE_ID,
    brokerTemplateId: process.env.EMAILJS_BROKER_TEMPLATE_ID,
  };
  const missing = Object.entries(values).filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) {
    console.warn(`EmailJS no está configurado. Faltan variables: ${missing.join(", ")}.`);
    return null;
  }
  return values as EmailJsConfig;
}

async function sendEmailJsTemplate(config: EmailJsConfig, templateId: string, templateParams: TemplateParams, label: string) {
  const response = await fetch(EMAILJS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      service_id: config.serviceId,
      template_id: templateId,
      user_id: config.publicKey,
      accessToken: config.privateKey,
      template_params: templateParams,
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "Sin detalle");
    throw new Error(`EmailJS falló para ${label}: estado ${response.status}. Detalle: ${details.slice(0, 300)}`);
  }
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function sendBookingEmails(booking: EmailBooking): Promise<void> {
  const emailJsConfig = getEmailJsConfig();
  if (!emailJsConfig) return;

  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || DEFAULT_ADMIN_NOTIFICATION_EMAIL;
  const params = buildEmailJsTemplateParams(booking, adminEmail);

  try {
    await sendEmailJsTemplate(emailJsConfig, emailJsConfig.adminTemplateId, params.admin, "admin");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "No se pudo enviar el correo administrativo con EmailJS.");
  }

  await wait(1200);

  try {
    await sendEmailJsTemplate(emailJsConfig, emailJsConfig.brokerTemplateId, params.broker, "broker");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "No se pudo enviar el correo al broker con EmailJS.");
  }
}
