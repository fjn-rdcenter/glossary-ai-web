"use client";

import {type ReactNode, useState} from "react";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";

/**
 * Wraps a disabled control and shows why it is disabled on hover, keyboard focus or tap.
 *
 * A disabled control cannot be focused and does not report clicks reliably, so the wrapper is the tooltip's
 * trigger and the control ignores the pointer.
 */
export function DisabledReason({reason, children}: {reason: string; children: ReactNode}) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip onOpenChange={setOpen} open={open}>
      <TooltipTrigger asChild>
        <span
          className="inline-flex cursor-not-allowed rounded-[7px] outline-none focus-visible:ring-2 focus-visible:ring-[#21175c]/40 [&>*]:pointer-events-none"
          onClick={(event) => {
            // Radix closes a tooltip when its trigger is clicked. A tap has no hover, so it has to open it.
            event.preventDefault();
            setOpen(true);
          }}
          tabIndex={0}
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px]" sideOffset={6}>
        {reason}
      </TooltipContent>
    </Tooltip>
  );
}
