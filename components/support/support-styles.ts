/** Class names the support screens share, in the look of the other dashboard screens. */

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c] focus-visible:ring-offset-1";
const BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-[7px] px-3.5 py-1.5 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-wait aria-disabled:opacity-50 " +
  FOCUS;

export const primaryButton = `${BUTTON} bg-[#21175c] text-white hover:bg-[#f06317]`;
export const outlineButton = `${BUTTON} border border-[#d8d2e1] bg-white text-[#21175c] hover:border-[#f06317] hover:text-[#f06317]`;
/** A square button that holds an icon alone. */
export const iconButton = `inline-grid size-9 shrink-0 place-items-center rounded-[7px] border border-[#d8d2e1] bg-white text-[#21175c] transition-colors hover:border-[#f06317] hover:text-[#f06317] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`;
export const textButton = `inline-flex min-h-7 items-center gap-1.5 rounded-[5px] px-1.5 text-[12px] font-semibold text-[#5f5968] transition-colors hover:text-[#f06317] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;
export const textLink = `rounded-[3px] font-semibold text-[#d5530d] underline underline-offset-2 hover:text-[#21175c] ${FOCUS}`;

export const card = "rounded-[8px] border border-[#ddd7e7] bg-white/85 shadow-[0_10px_30px_rgba(33,23,92,0.05)]";
export const fieldLabel = "block text-[13px] font-bold text-[#21175c]";
export const fieldHint = "text-[12px] leading-5 text-[#676170]";
export const textField =
  "w-full rounded-[7px] border border-[#b9b1c6] bg-white px-3 text-[14px] leading-6 text-[#1f2537] outline-none transition placeholder:text-[#8d8796] focus:border-[#6750a4] focus:ring-2 focus:ring-[#6750a4]/20 aria-invalid:ring-2 aria-invalid:ring-[#b42318]/50 read-only:opacity-60";
export const errorBox = "rounded-[7px] border border-[#f4b4ae] bg-[#fff4f2] px-3 py-2.5 text-[12px] leading-5 text-[#b42318]";
export const noticeBox = "rounded-[7px] border border-[#d7cffa] bg-[#f7f4ff] px-3 py-2.5 text-[12px] leading-5 text-[#4a378a]";
export const dialogContent = "max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[8px] border-[#d8d2e1] bg-white";
export const selectTrigger =
  "w-full rounded-[7px] data-[size=default]:h-10 border-[#d8d2e1] bg-white/90 px-3 text-[12px] font-semibold text-[#302a3a] shadow-none";
export const selectContent = "border-[#d8d2e1] bg-white";
