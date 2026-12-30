interface BrandMarkProps {
  inverted?: boolean;
  onClick?: () => void;
}

export function BrandMark({ inverted = false, onClick }: BrandMarkProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="9"
          fill={inverted ? '#2563EB' : '#0B1B36'}
        />
        <path
          d="M9 11.5L16 7.5L23 11.5V19.5L16 23.5L9 19.5V11.5Z"
          stroke={inverted ? '#FFFFFF' : '#60A5FA'}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M16 7.5V15.5M16 15.5L23 11.5M16 15.5L9 11.5"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="15.5" r="2.2" fill="#FFFFFF" />
      </svg>
      <span
        className={`font-heading text-lg font-bold tracking-tight whitespace-nowrap ${
          inverted ? 'text-white' : 'text-[#0B1B36]'
        }`}
      >
        Project<span className={inverted ? 'text-blue-300' : 'text-blue-600'}>Hub</span>
      </span>
    </button>
  );
}
