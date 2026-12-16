export function Course() {
  return (
    <svg viewBox="0 0 640 300" aria-hidden="true" className="course" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#236c62" />
          <stop offset="1" stopColor="#e4dea1" />
        </linearGradient>
        <pattern id="grass" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(58)">
          <rect width="35" height="70" fill="#fff" opacity=".06" />
        </pattern>
      </defs>
      <path fill="url(#sky)" d="M0 0H640V300H0z" />
      <circle cx="465" cy="111" r="63" fill="#fbe6a2" />
      <path fill="#61957a" d="M0 160L115 110 190 135 263 80 325 124 360 112 425 149 540 104 640 126V300H0z" />
      <path fill="#327769" d="M0 190Q180 91 384 167Q500 204 640 97V300H0z" />
      <path fill="#145549" d="M0 195Q260 132 420 198Q545 159 640 162V300H0z" />
      {[83, 56, 90, 64, 140, 96, 60, 107, 80, 150, 117].map((h, i) => (
        <path
          key={i}
          fill="#103f37"
          transform={'translate(' + (i < 6 ? 166 + i * 23 : 434 + i * 19) + ' 204) scale(' + h / 100 + ')'}
          d="M0 -100L-12 -60H-7L-21 -31H-14L-28 0H28L14 -31H21L7 -60H12Z"
        />
      ))}
      <path fill="#6ba660" d="M0 300V189Q201 145 343 206Q455 226 640 173V300Z" />
      <path fill="url(#grass)" d="M0 300V189Q201 145 343 206Q455 226 640 173V300Z" />
      <path fill="#bed078" d="M228 238C209 215 421 203 528 215S594 240 476 240 318 264 228 238" />
      <ellipse cx="432" cy="225" rx="9" ry="3" fill="#295741" />
      <path stroke="white" strokeWidth="3" d="M432 225V100" />
      <path fill="#ff704e" d="M433 100L496 116 433 134Z" />
      <path fill="#205e44" d="M0 244Q196 185 360 288Q490 242 640 234V300H0Z" />
      <path fill="#103f37" d="M0 270Q200 210 386 300H0ZM379 300Q545 290 640 251V300Z" />
    </svg>
  );
}
