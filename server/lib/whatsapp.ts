export interface WhatsAppResponse {
  success: boolean;
  message?: string;
  data?: unknown;
  error?: string;
}

export async function sendWhatsAppNotification(
  phone: string | null | undefined,
  message: string,
): Promise<WhatsAppResponse> {
  if (!phone || phone.trim() === "") {
    return {
      success: false,
      error: "Nomor WhatsApp tidak tersedia",
    };
  }

  let normalized = phone.replace(/[^0-9]/g, "");
  if (normalized.startsWith("0")) {
    normalized = "62" + normalized.slice(1);
  } else if (!normalized.startsWith("62") && normalized.length > 5) {
    normalized = "62" + normalized;
  }

  const apiUrl = process.env.WHATSAPP_API_URL || "https://api.fonnte.com/send";
  const apiToken = process.env.WHATSAPP_API_TOKEN || "dummy_fonnte_token_123456";

  if (apiToken.includes("dummy") || apiToken === "your_whatsapp_gateway_token") {
    console.log(`[WhatsApp Mock] -> ${normalized}: "${message}"`);
    return {
      success: true,
      message: `[Simulasi WA] Terkirim ke ${normalized}: "${message}"`,
      data: { mock: true, recipient: normalized, body: message },
    };
  }

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: apiToken,
      },
      body: JSON.stringify({
        target: normalized,
        message,
        countryCode: "62",
      }),
    });

    const data = await res.json().catch(() => ({ status: res.status }));
    if (!res.ok) {
      return {
        success: false,
        error: `Gateway error HTTP ${res.status}`,
        data,
      };
    }

    return {
      success: true,
      message: `Notifikasi WA terkirim ke ${normalized}`,
      data,
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      success: false,
      error: err.message,
    };
  }
}
