import { MeetingStatus, TaskPriority, TaskStatus } from "@prisma/client";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ClubMeetingsManager } from "./ClubMeetingsManager";
import { ClubTasksManager } from "./ClubTasksManager";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

describe("meetings & tasks accessibility markup", () => {
  it("renders ClubMeetingsManager with labeled inputs and headings", () => {
    const html = renderToStaticMarkup(
      createElement(ClubMeetingsManager, {
        clubId: "club-a",
        meetings: [
          {
            id: "m-1",
            title: "Haftalık Toplantı",
            agenda: "Etkinlik planı",
            summary: null,
            scheduledAt: "2026-12-25T11:00:00.000Z",
            location: "B-101",
            status: MeetingStatus.PLANNED,
            decisions: [],
          },
        ],
      }),
    );

    expect(html).toContain('for="meeting-title"');
    expect(html).toContain('id="meeting-title"');
    expect(html).toContain('for="meeting-date"');
    expect(html).toContain("<h2");
    expect(html).toContain("Haftalık Toplantı");
  });

  it("renders ClubTasksManager with labeled controls for task creation and status", () => {
    const html = renderToStaticMarkup(
      createElement(ClubTasksManager, {
        clubId: "club-a",
        members: [{ userId: "u-1", fullName: "Ayşe Demir" }],
        tasks: [
          {
            id: "t-1",
            title: "Sunum hazırla",
            description: "Açılış sunumu",
            status: TaskStatus.TODO,
            priority: TaskPriority.HIGH,
            dueAt: null,
            assignee: { id: "u-1", fullName: "Ayşe Demir" },
          },
        ],
      }),
    );

    expect(html).toContain('for="task-title"');
    expect(html).toContain('for="task-assignee"');
    expect(html).toContain('for="task-priority"');
    expect(html).toContain('for="task-status-t-1"');
    expect(html).toContain('id="task-status-t-1"');
  });
});
