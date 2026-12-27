export function SheetCraftLogo({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded spreadsheet frame notched bottom-right for cursor */}
      <path
        d="M16.5 27H7.5C4.73858 27 2.5 24.7614 2.5 22V8.5C2.5 5.73858 4.73858 3.5 7.5 3.5H21.5C24.2614 3.5 26.5 5.73858 26.5 8.5V16"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Clean rounded header & grid cells */}
      <rect x="6.5" y="7.5" width="16" height="3.2" rx="1.4" fill="currentColor" />
      <rect x="6.5" y="13" width="6.8" height="3" rx="1.3" fill="currentColor" />
      <rect x="15.2" y="13" width="7.3" height="3" rx="1.3" fill="currentColor" />
      <rect x="6.5" y="18.2" width="6.8" height="3" rx="1.3" fill="currentColor" />
      <rect x="15.2" y="18.2" width="3.2" height="3" rx="1.2" fill="currentColor" />
      <rect x="6.5" y="23.2" width="6.8" height="1.8" rx="0.9" fill="currentColor" opacity="0.2" />
      {/* Burnt-orange precision cursor arrow */}
      <path
        d="M19.8 18.6L29.2 22.8C29.8 23.07 29.75 23.94 29.12 24.13L25.65 25.18L24.55 28.65C24.36 29.27 23.49 29.33 23.22 28.73L18.92 19.43C18.69 18.92 19.29 18.37 19.8 18.6Z"
        fill="#C65D38"
      />
    </svg>
  );
}
