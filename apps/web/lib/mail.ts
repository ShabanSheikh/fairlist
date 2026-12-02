import { connect } from "node:net";

export type MailEnv = {
  smtpHost: string;
  smtpPort: number;
  smtpFrom: string;
  emailMode: string;
  appBaseUrl: string;
};

export function mailEnvFromProcess(): MailEnv {
  return {
    smtpHost: process.env.SMTP_HOST ?? "127.0.0.1",
    smtpPort: Number(process.env.SMTP_PORT ?? "1025"),
    smtpFrom: process.env.SMTP_FROM ?? "alerts@fairlist.local",
    emailMode: process.env.EMAIL_MODE ?? "capture",
    appBaseUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000").replace(
      /\/$/,
      "",
    ),
  };
}

function encodeHeader(value: string): string {
  return value.replace(/\r?\n/g, "");
}

/** Minimal SMTP client for Mailpit / capture mode (no TLS). */
export async function sendSmtpMessage(
  env: MailEnv,
  to: string,
  subject: string,
  body: string,
): Promise<void> {
  if (env.emailMode === "disabled") {
    return;
  }

  const lines = [
    `From: ${encodeHeader(env.smtpFrom)}`,
    `To: ${encodeHeader(to)}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
    "",
  ];
  const payload = lines.join("\r\n");

  await new Promise<void>((resolve, reject) => {
    const socket = connect(env.smtpPort, env.smtpHost);
    let stage = "greet";
    let buffer = "";

    const fail = (err: Error) => {
      socket.destroy();
      reject(err);
    };

    const send = (cmd: string) => {
      socket.write(`${cmd}\r\n`);
    };

    socket.on("error", fail);
    socket.on("data", (chunk: Buffer) => {
      buffer += chunk.toString("utf8");
      while (buffer.includes("\r\n")) {
        const idx = buffer.indexOf("\r\n");
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const code = Number.parseInt(line.slice(0, 3), 10);
        if (Number.isNaN(code)) continue;

        if (stage === "greet" && code === 220) {
          send("EHLO fairlist.local");
          stage = "ehlo";
        } else if (stage === "ehlo" && code === 250) {
          if (line.startsWith("250 ")) {
            send(`MAIL FROM:<${env.smtpFrom}>`);
            stage = "mail";
          }
        } else if (stage === "mail" && code === 250) {
          send(`RCPT TO:<${to}>`);
          stage = "rcpt";
        } else if (stage === "rcpt" && code === 250) {
          send("DATA");
          stage = "data";
        } else if (stage === "data" && code === 354) {
          send(payload);
          send(".");
          stage = "body";
        } else if (stage === "body" && code === 250) {
          send("QUIT");
          stage = "quit";
        } else if (stage === "quit") {
          socket.end();
          resolve();
        } else if (code >= 400) {
          fail(new Error(`SMTP error ${code}: ${line}`));
        }
      }
    });

    socket.on("end", () => resolve());
    socket.setTimeout(15_000, () => fail(new Error("SMTP timeout")));
  });
}

export async function sendAlertVerificationEmail(
  to: string,
  verifyToken: string,
  env: MailEnv = mailEnvFromProcess(),
): Promise<void> {
  const link = `${env.appBaseUrl}/alerts/verify?token=${encodeURIComponent(verifyToken)}`;
  const body = [
    "Confirm your FairList job alert subscription.",
    "",
    `Open this link to verify: ${link}`,
    "",
    "If you did not request this, ignore this message.",
  ].join("\n");
  await sendSmtpMessage(env, to, "Verify your FairList job alert", body);
}