import { StudyPicker } from "@/components/StudyPicker";
import { TimerSettings } from "@/components/TimerSettings";
import type { Year } from "@/lib/year";

export function StudyOptions({ year }: { year: Year }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <StudyPicker year={year} />
      <TimerSettings />
    </div>
  );
}
