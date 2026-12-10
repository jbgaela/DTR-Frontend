import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DailyRecord, Period, Profile } from "../api";
import { api } from "../api";
import { ExportsView } from "./ExportsView";

const profile: Profile = {
  employeeName: "Test Employee",
  employeeId: "E-1",
  position: "Engineer",
  projectAssignment: "Project",
  validatorName: "Validator",
  supervisorName: "Supervisor",
  shiftStartMinute: 480,
  shiftEndMinute: 960,
  standardBreakMinutes: 60,
  regularLimitMinutes: 480,
  nightStartMinute: 1320,
  nightEndMinute: 360,
  workdayMask: 62,
  timezone: "Asia/Manila"
};

const record = (overrides: Partial<DailyRecord> = {}): DailyRecord => ({
  id: "record-1",
  workDate: "09/21/2026",
  dayType: "WORKDAY",
  clockInMinute: 480,
  clockOutMinute: 7,
  endsNextDay: true,
  breakMinutes: 0,
  calculationMode: "AUTO",
  regularMinutes: 480,
  nightDiffMinutes: 0,
  regularOtMinutes: 360,
  nightDiffOtMinutes: 123,
  restDayMinutes: 0,
  restDayOtMinutes: 0,
  holidayMinutes: 0,
  activity: "Credits & Collection System",
  accomplishmentType: "",
  accomplishmentStatus: "",
  hoursSpentMinutes: 0,
  remarks: "",
  tasks: [{ id: "task-1", position: 0, text: "Completed the task" }],
  ...overrides
});

const period: Period = { id: "period-1", startDate: "09/16/2026", endDate: "09/30/2026", dailyRecords: [record()], leaveRequest: null };

const renderView = (notify = vi.fn(), records = [record()]) => render(
  <ExportsView
    period={{ ...period, dailyRecords: records }}
    profile={profile}
    records={records}
    missingSummary={{ missing: 0, today: 0, upcoming: 0 }}
    nextMissing={null}
    onSelect={vi.fn()}
    onGoTo={vi.fn()}
    notify={notify}
  />
);

describe("ExportsView", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:test") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("offers the overtime activity workbook alongside the existing exports", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();
    const download = vi.spyOn(api, "exportWorkbook").mockResolvedValue({ blob: new Blob(["xlsx"]), filename: "Overtime Activity - Test Employee - September 16 - 30.xlsx" });
    renderView(notify);

    expect(screen.getByText("Overtime activity workbook")).toBeInTheDocument();
    expect(screen.getByText("1 overtime date · Company overtime activity template")).toBeInTheDocument();
    expect(screen.getByText(/Time Spent uses the validated DTR OT hours, not elapsed time\./)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Download overtime activity" }));

    await waitFor(() => expect(download).toHaveBeenCalledWith("period-1", "overtime"));
    expect(notify).toHaveBeenCalledWith("success", "Overtime activity workbook download started.");
  });

  it("shows the backend download error without starting a file", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();
    vi.spyOn(api, "exportWorkbook").mockRejectedValue(new Error("Overtime export failed"));
    renderView(notify);

    await user.click(screen.getByRole("button", { name: "Download overtime activity" }));

    expect(await screen.findByText("Overtime export failed")).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("error", "Overtime export failed");
  });
});
