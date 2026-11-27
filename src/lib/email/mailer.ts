import net from "net";
import tls from "tls";

export interface SendOtpResult {
  success: boolean;
  error?: string;
  message?: string;
}

/**
 * Sends a 6-digit login OTP code to the user's verified registered email.
 * Never logs the OTP code or secret data.
 */
export async function sendOtpEmail(toEmail: string, otpCode: string): Promise<SendOtpResult> {
  const subject = "Kode Verifikasi Login Racik / Your Racik Login Code";
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Kode Verifikasi Login</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #fafafa; margin: 0; padding: 40px 20px; color: #171717;">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 24px; padding: 36px; border: 1px solid #e5e5e5; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
    <div style="text-align: center; margin-bottom: 24px;">
      <div style="display: inline-block; width: 44px; height: 44px; background-color: #d97706; border-radius: 14px; line-height: 44px; text-align: center; color: #ffffff; font-weight: bold; font-size: 20px;">
        ☕
      </div>
      <h2 style="margin: 12px 0 4px 0; font-size: 20px; font-weight: 700; color: #171717;">Konfirmasi Login RACIK</h2>
      <p style="margin: 0; font-size: 14px; color: #737373;">Masukkan kode berikut untuk melanjutkan ke akun Anda:</p>
    </div>

    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 16px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #b45309; font-family: monospace;">
        ${otpCode}
      </span>
    </div>

    <p style="font-size: 13px; color: #737373; text-align: center; line-height: 1.5; margin: 0 0 16px 0;">
      Kode ini berlaku selama <strong>10 menit</strong> dan hanya dapat digunakan satu kali.
      Jangan berikan kode ini kepada siapa pun.
    </p>

    <div style="border-top: 1px solid #f5f5f5; padding-top: 16px; text-align: center;">
      <p style="font-size: 11px; color: #a3a3a3; margin: 0;">
        Jika Anda tidak merasa mencoba login ke RACIK, abaikan email ini atau amankan kata sandi akun Anda.
      </p>
    </div>
  </div>
</body>
</html>
`;

  const textBody = `RACIK - Konfirmasi Login\n\nKode verifikasi login Anda adalah: ${otpCode}\n\nKode ini berlaku selama 10 menit dan hanya dapat digunakan 1 kali. Jangan bagikan kode ini kepada siapa pun.\n\nJika Anda tidak melakukan login, abaikan pesan ini.`;

  // 1. Check for Resend API
  if (process.env.RESEND_API_KEY) {
    try {
      const from = process.env.SMTP_FROM || process.env.RESEND_FROM || "Racik <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [toEmail],
          subject,
          html: htmlBody,
          text: textBody,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("[Email OTP] Resend API error:", res.status, errorText);
        return { success: false, error: "EMAIL_SEND_FAILED", message: "Failed to send email via provider." };
      }

      return { success: true };
    } catch (err) {
      console.error("[Email OTP] Resend dispatch exception:", (err as Error).message);
      return { success: false, error: "EMAIL_SEND_FAILED", message: "Error contacting email provider." };
    }
  }

  // 2. Check for standard SMTP configuration (production or local)
  const smtpHost = process.env.SMTP_HOST || (process.env.NODE_ENV === "development" ? "127.0.0.1" : undefined);
  const smtpPort = parseInt(process.env.SMTP_PORT || (smtpHost === "127.0.0.1" ? "54325" : "587"), 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || "Racik <noreply@racik.id>";

  if (smtpHost) {
    try {
      const sent = await sendRawSmtp({
        host: smtpHost,
        port: smtpPort,
        user: smtpUser,
        pass: smtpPass,
        from: smtpFrom,
        to: toEmail,
        subject,
        html: htmlBody,
        text: textBody,
      });

      if (sent) return { success: true };
    } catch (smtpErr) {
      console.error("[Email OTP] SMTP dispatch exception:", (smtpErr as Error).message);
    }
  }

  // 3. If no server email infrastructure is configured:
  // Strict requirement: report missing configuration cleanly and DO NOT make an unsafe fallback.
  console.error(
    "[Email OTP] Server email delivery is not configured. Please configure SMTP_HOST/SMTP_USER/SMTP_PASS or RESEND_API_KEY."
  );

  return {
    success: false,
    error: "EMAIL_NOT_CONFIGURED",
    message: "Layanan pengiriman email server belum dikonfigurasi. Akses tetap terkunci demi keamanan.",
  };
}

interface SmtpOptions {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Lightweight, zero-dependency SMTP client using Node.js built-in sockets.
 */
function sendRawSmtp(opts: SmtpOptions): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const isSecure = opts.port === 465;
    const socket = isSecure ? tls.connect(opts.port, opts.host) : net.connect(opts.port, opts.host);

    let step = 0;
    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new Error("SMTP connection timed out"));
    }, 15000);

    const cleanup = () => {
      clearTimeout(timeout);
      socket.end();
    };

    socket.setEncoding("utf8");

    socket.on("error", (err) => {
      cleanup();
      reject(err);
    });

    socket.on("data", (data: string) => {
      const code = parseInt(data.substring(0, 3), 10);

      // Simple SMTP state machine
      if (step === 0 && (code === 220 || code === 250)) {
        step = 1;
        socket.write(`EHLO racik.local\r\n`);
      } else if (step === 1 && code === 250) {
        if (opts.user && opts.pass) {
          step = 2;
          socket.write(`AUTH LOGIN\r\n`);
        } else {
          step = 5;
          socket.write(`MAIL FROM:<${extractEmail(opts.from)}>\r\n`);
        }
      } else if (step === 2 && code === 334) {
        step = 3;
        socket.write(`${Buffer.from(opts.user || "").toString("base64")}\r\n`);
      } else if (step === 3 && code === 334) {
        step = 4;
        socket.write(`${Buffer.from(opts.pass || "").toString("base64")}\r\n`);
      } else if (step === 4 && code === 235) {
        step = 5;
        socket.write(`MAIL FROM:<${extractEmail(opts.from)}>\r\n`);
      } else if (step === 5 && code === 250) {
        step = 6;
        socket.write(`RCPT TO:<${extractEmail(opts.to)}>\r\n`);
      } else if (step === 6 && code === 250) {
        step = 7;
        socket.write(`DATA\r\n`);
      } else if (step === 7 && code === 354) {
        step = 8;
        const boundary = `----=_Part_${Date.now()}`;
        const rawMessage = [
          `From: ${opts.from}`,
          `To: ${opts.to}`,
          `Subject: ${opts.subject}`,
          `MIME-Version: 1.0`,
          `Content-Type: multipart/alternative; boundary="${boundary}"`,
          ``,
          `--${boundary}`,
          `Content-Type: text/plain; charset=utf-8`,
          `Content-Transfer-Encoding: 7bit`,
          ``,
          opts.text,
          ``,
          `--${boundary}`,
          `Content-Type: text/html; charset=utf-8`,
          `Content-Transfer-Encoding: 7bit`,
          ``,
          opts.html,
          ``,
          `--${boundary}--`,
          `.`,
          ``,
        ].join("\r\n");
        socket.write(rawMessage);
      } else if (step === 8 && code === 250) {
        cleanup();
        resolve(true);
      } else if (code >= 400) {
        cleanup();
        reject(new Error(`SMTP server rejected with code ${code}: ${data.trim()}`));
      }
    });
  });
}

function extractEmail(addr: string): string {
  const match = addr.match(/<([^>]+)>/);
  return match ? match[1] : addr.trim();
}
