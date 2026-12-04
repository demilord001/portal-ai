import { Logo } from "@/components/brand/logo";

const TOOL_CHIPS = ["Writing", "Images", "Voice", "Business"] as const;

export function SubscriptionConsolidation() {
  return (
    <div className="rounded-[16px] border border-line bg-surface p-5 sm:p-8">
      {/* Mobile and tablet diagram (vertical convergence) */}
      <div className="flex flex-col items-center md:hidden">
        <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
          {TOOL_CHIPS.map((label) => (
            <div
              key={label}
              className="flex h-10 items-center justify-center rounded-[12px] border border-line bg-bg px-3 text-sm font-medium text-ink"
            >
              {label}
            </div>
          ))}
        </div>

        <svg
          viewBox="0 0 240 64"
          className="h-16 w-60 max-w-full"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M58 0 V24 C58 34 120 30 120 44 V64"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <path
            d="M182 0 V24 C182 34 120 30 120 44 V64"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <circle cx="120" cy="40" r="4" className="fill-green" />
        </svg>

        <div className="flex items-center justify-center rounded-[12px] border border-green/40 bg-tint px-5 py-3">
          <Logo size={28} withWordmark />
        </div>
      </div>

      {/* Desktop diagram (horizontal convergence) */}
      <div className="hidden items-center justify-between gap-0 md:flex">
        <div className="grid w-44 shrink-0 grid-cols-1 gap-3">
          {TOOL_CHIPS.map((label) => (
            <div
              key={label}
              className="flex h-11 items-center justify-center rounded-[12px] border border-line bg-bg px-4 text-sm font-medium text-ink"
            >
              {label}
            </div>
          ))}
        </div>

        <svg
          viewBox="0 0 260 212"
          className="h-[212px] w-full max-w-[280px] shrink"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 22 C88 22 96 106 176 106 H260"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <path
            d="M0 78 C78 78 96 106 176 106"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <path
            d="M0 134 C78 134 96 106 176 106"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <path
            d="M0 190 C88 190 96 106 176 106"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <circle cx="176" cy="106" r="4.5" className="fill-green" />
        </svg>

        <div className="flex shrink-0 items-center justify-center rounded-[16px] border border-green/40 bg-tint px-6 py-4">
          <Logo size={32} withWordmark />
        </div>
      </div>
    </div>
  );
}
