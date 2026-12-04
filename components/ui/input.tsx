import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/cn";

export interface InputProps extends React.ComponentProps<"input"> {
  error?: boolean;
}

function Input({
  className,
  type,
  error = false,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const isInvalid = error || ariaInvalid === true || ariaInvalid === "true";

  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      aria-invalid={isInvalid || undefined}
      className={cn(
        "h-12 w-full min-w-0 rounded-[12px] border border-line bg-surface px-3.5 text-base text-ink transition-colors duration-150 placeholder:text-muted focus-visible:border-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:outline-danger",
        className
      )}
      {...props}
    />
  );
}

export { Input };
