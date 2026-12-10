import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DailyRecord, DailyRecordInput, DaySaveResult, HolidayAcknowledgement, HolidayCalendar, Period, Profile } from "../api";
import { UnsavedProvider } from "../components/unsaved";
import { messages as m } from "../constants/messages";
import { DailyEntryView } from "./DailyEntryView";

const profile: Profile = {
  employeeName: "Demo Employee",
  employeeId: "DEMO-0001",
  position: "Software Engineer",
  projectAssignment: "Demo",
  validatorName: "Validator",
  supervisorName: "Supervisor",
  shiftStartMinute: 420,
  shiftEndMinute: 960,
  standardBreakMinutes: 60,
  regularLimitMinutes: 480,
  nightStartMinute: 1320,
  nightEndMinute: 360,
  workdayMask: 62,
  timezone: "Asia/Manila"
};

const period: Period = { id: "period-1", startDate: "11/01/2026", endDate: "11/15/2026", dailyRecords: [], leaveRequest: null };
const record: DailyRecord = {
  id: "record-1",
  workDate: "11/01/2026",
  dayType: "WORKDAY",
  clockInMinute: 420,
  clockOutMinute: 960,
  endsNextDay: false,
  breakMinutes: 60,
  calculationMode: "AUTO",
  regularMinutes: 480,
  nightDiffMinutes: 0,
  regularOtMinutes: 0,
  nightDiffOtMinutes: 0,
  restDayMinutes: 0,
  restDayOtMinutes: 0,
  holidayMinutes: 0,
  activity: "API Development",
  accomplishmentType: "",
  accomplishmentStatus: "",
  hoursSpentMinutes: 480,
  remarks: "",
  tasks: []
};
const { id: _recordId, ...newRecord } = record;
const holidayCalendar: HolidayCalendar = {
  version: "ph-national-2026-v1",
  status: "REVIEWED",
  years: [{ year: 2026, status: "REVIEWED" }],
  holidays: [{ date: "2026-11-01", name: "Synthetic Holiday", classification: "SPECIAL_NON_WORKING", isNonWorking: true, source: "OFFICIAL_PROCLAMATION", sourceUrl: "https://example.gov.ph" }]
};
const previewHours = { regularMinutes: 0, nightDiffMinutes: 0, regularOtMinutes: 0, nightDiffOtMinutes: 0, restDayMinutes: 0, restDayOtMinutes: 0, holidayMinutes: 0 };

const renderEntry = (value: DailyRecord | Omit<DailyRecord, "id">, onSave = vi.fn(async (_input: DailyRecordInput, _acknowledgement?: HolidayAcknowledgement): Promise<DaySaveResult> => ({ status: "saved", record: { ...record, ...value } as DailyRecord }))) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <UnsavedProvider value={{ dirty: false, setDirty: vi.fn(), requestConfirmation: async () => true }}>
      <DailyEntryView
        record={value}
        profile={profile}
        period={period}
        holidayCalendar={holidayCalendar}
        dates={["11/01/2026"]}
        selectedDate="11/01/2026"
        today="11/13/2026"
        onDate={vi.fn()}
        onSave={onSave}
        onClear={async () => true}
        saving={false}
        clearing={false}
      />
    </UnsavedProvider>
  </QueryClientProvider>
);

afterEach(() => vi.unstubAllGlobals());

describe("DailyEntryView holiday confirmation", () => {
  it("lets the user confirm an unchanged saved workday on a non-working holiday", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async (_input: DailyRecordInput, _acknowledgement?: HolidayAcknowledgement): Promise<DaySaveResult> => ({ status: "saved", record }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ regularMinutes: 480, nightDiffMinutes: 0, regularOtMinutes: 0, nightDiffOtMinutes: 0, restDayMinutes: 0, restDayOtMinutes: 0, holidayMinutes: 0 }) }));

    renderEntry(record, onSave);

    const saveButton = screen.getByRole("button", { name: "Save entry" });
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);
    expect(screen.getByRole("dialog")).toHaveTextContent("Synthetic Holiday");
    expect(onSave).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save as Workday" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][1]).toEqual({ date: "11/01/2026", calendarVersion: holidayCalendar.version });
  });
});

describe("DailyEntryView workday time rules", () => {
  it("shows the default application value", () => {
    renderEntry(record);
    expect(screen.getByLabelText("Application")).toHaveValue("Credits & Collection System");
  });

  it("warns and blocks saving a workday without both times", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async (): Promise<DaySaveResult> => ({ status: "saved", record }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours }));

    renderEntry({ ...newRecord, clockInMinute: null, clockOutMinute: null }, onSave);

    expect(screen.getByText(m.workdayTimeError, { exact: false })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save entry" }));

    expect(screen.getAllByText(m.workdayTimeError).length).toBeGreaterThan(0);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves after the user explicitly applies shift times", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async (_input: DailyRecordInput): Promise<DaySaveResult> => ({ status: "saved", record }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours }));

    renderEntry({ ...newRecord, clockInMinute: null, clockOutMinute: null }, onSave);

    await user.click(screen.getByRole("button", { name: "Use shift times" }));
    await user.click(screen.getByRole("button", { name: "Save entry" }));
    await user.click(screen.getByRole("button", { name: "Save as Workday" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0]).toMatchObject({ clockInMinute: 420, clockOutMinute: 960, dayType: "WORKDAY" });
  });
});

describe("DailyEntryView taskless holiday rules", () => {
  it("blocks saving a taskless holiday that has clock times", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async (): Promise<DaySaveResult> => ({ status: "saved", record }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours }));

    renderEntry({ ...newRecord, dayType: "HOLIDAY", clockInMinute: 420, clockOutMinute: 960 }, onSave);

    await user.click(screen.getByRole("button", { name: "Save entry" }));

    expect(screen.getByText(m.holidayTaskError)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("blocks saving a holiday with tasks but no clock times", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async (): Promise<DaySaveResult> => ({ status: "saved", record }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours }));

    renderEntry({
      ...newRecord,
      dayType: "HOLIDAY",
      clockInMinute: null,
      clockOutMinute: null,
      tasks: [{ id: "task-1", position: 0, text: "Worked the holiday" }]
    }, onSave);

    await user.click(screen.getByRole("button", { name: "Save entry" }));

    expect(screen.getAllByText(m.holidayTimeError).length).toBeGreaterThan(0);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("explains a flagged legacy taskless holiday and its zero hours", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours }));

    renderEntry({ ...record, dayType: "HOLIDAY", holidayMinutes: 0, regularMinutes: 0, holidayNeedsReview: true });

    expect(screen.getByText(m.holidayTasklessReview)).toBeInTheDocument();
    expect(screen.getByText(m.holidayTasklessNote)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Task lines"), "Worked the holiday");
    expect(screen.getByText(m.holidayTasklessReview)).toBeInTheDocument();
  });

  it("sends hasTasks in the preview request body", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => previewHours });
    vi.stubGlobal("fetch", fetchMock);

    renderEntry({ ...newRecord, dayType: "HOLIDAY", clockInMinute: 420, clockOutMinute: 960 });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/daily-hours/preview"))).toBe(true);
    });
    const previewCall = fetchMock.mock.calls.find(([url]) => String(url).includes("/api/daily-hours/preview"));
    const body = JSON.parse(String(previewCall?.[1]?.body));
    expect(body.hasTasks).toBe(false);
    expect(body.dayType).toBe("HOLIDAY");
  });
});
