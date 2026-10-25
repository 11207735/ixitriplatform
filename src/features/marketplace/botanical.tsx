export function Botanical({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`pw-botanical ${className}`}
      viewBox="0 0 150 90"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 82C61 66 101 40 128 10M48 69C44 54 45 44 40 28M78 53C75 41 78 30 74 15M101 34C112 35 128 37 141 29" />
        <path d="M42 48C29 48 25 41 24 34C33 32 40 36 42 48ZM46 60C31 59 28 54 27 47C37 45 44 50 46 60ZM41 33C31 29 32 22 34 16C41 18 45 24 41 33ZM77 34C67 34 63 27 64 20C73 20 77 26 77 34ZM78 46C87 41 90 34 87 28C79 32 76 38 78 46ZM59 64C57 52 62 45 69 43C74 51 68 60 59 64ZM91 43C91 32 95 25 102 23C105 31 100 38 91 43ZM110 29C107 17 111 10 117 7C122 14 119 23 110 29ZM119 34C126 23 134 22 141 24C139 33 132 36 119 34ZM31 77C24 65 18 63 12 65C14 74 20 77 31 77ZM96 43C108 40 114 43 117 49C109 54 100 50 96 43Z" />
      </g>
    </svg>
  );
}

export function BotanicalDivider() {
  return (
    <div className="pw-divider" aria-hidden="true">
      <span />
      <Botanical />
      <span />
    </div>
  );
}
