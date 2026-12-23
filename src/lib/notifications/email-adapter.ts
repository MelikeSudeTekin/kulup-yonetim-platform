import { NotificationType } from "@prisma/client";

export interface EmailMessage {
  toUserId: string;
  toEmail: string;
  subject: string;
  text: string;
  dedupeKey: string;
}

export interface EmailTransport {
  send(message: EmailMessage): Promise<void>;
}

const TYPE_PREFIX: Record<NotificationType, string> = {
  ANNOUNCEMENT: "Duyuru",
  EVENT_REMINDER: "Etkinlik Hatırlatması",
  EVENT_CONFLICT: "Takvim Çakışması",
  MEMBERSHIP_STATUS: "Üyelik Durumu",
  TASK_ASSIGNED: "Görev Bildirimi",
  SURVEY_INVITE: "Anket Daveti",
  SYSTEM: "Sistem Bildirimi",
};

/** Renders a Turkish notification email template without embedding secrets or tokens. */
export function renderNotificationEmailTemplate(params: {
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string | null | undefined;
}): { subject: string; text: string } {
  const prefix = TYPE_PREFIX[params.type] ?? "Bildirim";
  const subject = `[Kampüs Platform] ${prefix}: ${params.title}`;
  const lines = [params.body];
  if (params.linkUrl) {
    lines.push("", `Detaylar için platformu ziyaret edebilirsiniz: ${params.linkUrl}`);
  }
  return {
    subject,
    text: lines.join("\n"),
  };
}

/**
 * Bounded in-memory email queue with deduplication and batch limits.
 * Prevents unbounded memory growth or burst fan-out during bulk announcements.
 */
export class BoundedEmailQueue {
  private readonly queue: EmailMessage[] = [];
  private readonly seenKeys = new Set<string>();
  public readonly maxQueueSize: number;
  public readonly maxBatchSize: number;

  constructor(options?: { maxQueueSize?: number; maxBatchSize?: number }) {
    this.maxQueueSize = options?.maxQueueSize ?? 500;
    this.maxBatchSize = options?.maxBatchSize ?? 50;
  }

  enqueue(message: EmailMessage): {
    accepted: boolean;
    reason?: "DUPLICATE" | "QUEUE_FULL";
  } {
    if (this.seenKeys.has(message.dedupeKey)) {
      return { accepted: false, reason: "DUPLICATE" };
    }
    if (this.queue.length >= this.maxQueueSize) {
      return { accepted: false, reason: "QUEUE_FULL" };
    }

    this.seenKeys.add(message.dedupeKey);
    this.queue.push(message);
    return { accepted: true };
  }

  async drainBatch(transport: EmailTransport): Promise<number> {
    const batch = this.queue.splice(0, this.maxBatchSize);
    for (const msg of batch) {
      await transport.send(msg);
    }
    return batch.length;
  }

  size(): number {
    return this.queue.length;
  }

  clear(): void {
    this.queue.length = 0;
    this.seenKeys.clear();
  }
}

export const defaultEmailQueue = new BoundedEmailQueue({
  maxQueueSize: 500,
  maxBatchSize: 50,
});
