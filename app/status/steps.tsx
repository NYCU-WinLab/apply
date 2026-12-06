import { Progress } from "@/components/ui/progress"
import { STEPS } from "@/lib/status-steps"
import { cn } from "@/lib/utils"

/** The bar and its step names; `done` steps are behind the applicant. */
export function StatusSteps({ done }: { done: number }) {
  return (
    <div className="flex flex-col gap-2">
      <Progress value={done} max={STEPS.length} aria-label="申請進度" />
      <ol className="flex justify-between gap-2">
        {STEPS.map((step, i) => (
          <li
            key={step}
            aria-current={i === done ? "step" : undefined}
            className={cn(
              "text-body",
              i > done && "text-muted-foreground",
              i === done && "font-medium"
            )}
          >
            {step}
          </li>
        ))}
      </ol>
    </div>
  )
}
