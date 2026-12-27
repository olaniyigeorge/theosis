export default function Dawn() {
  return (
    <div className="landscape" aria-hidden="true">
      <svg viewBox="0 0 1440 960" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#10162f" />
            <stop offset=".29" stopColor="#48436a" />
            <stop offset=".5" stopColor="#d5807c" />
            <stop offset=".67" stopColor="#ffca87" />
          </linearGradient>
          <radialGradient id="light">
            <stop stopColor="#fff3ba" />
            <stop offset=".42" stopColor="#ffab60" stopOpacity=".55" />
            <stop offset="1" stopColor="#ec8a77" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sand" x2=".2" y2="1">
            <stop stopColor="#c56e61" />
            <stop offset=".8" stopColor="#4e344c" />
          </linearGradient>
          <linearGradient id="shadow" x2="0" y2="1">
            <stop stopColor="#472e47" />
            <stop offset="1" stopColor="#121629" />
          </linearGradient>
          <filter id="grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".65"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <path fill="url(#sky)" d="M0 0H1440V960H0z" />
        <g className="sky-stars">
          {Array.from({ length: 190 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 677) % 1440}
              cy={(i * i * 19 + 73 * i) % 383}
              r={i % 7 === 0 ? 1.25 : 0.65}
              fill="#ffefce"
              opacity={0.25 + (i % 6) / 9}
            />
          ))}
        </g>
        <g className="sun">
          <circle cx="1060" cy="472" r="515" fill="url(#light)" />
          <circle cx="1060" cy="472" r="111" fill="#fff2c4" />
          {[139, 177, 239].map((r) => (
            <circle
              key={r}
              cx="1060"
              cy="472"
              r={r}
              fill="none"
              stroke="#ffeab6"
              strokeOpacity=".4"
              strokeWidth=".8"
            />
          ))}
        </g>
        <path
          fill="#ffe5bb"
          opacity=".26"
          d="M1100 421l170-11 41-8 129-1v11zm-360 32 130-13 35 3 130 8z"
        />
        <g
          className="birds"
          fill="none"
          stroke="#542f41"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M1174 334q9-1 14 6 4-9 16-11M1150 354q6-1 10 4 3-7 11-7M1209 361q5-2 9 3 3-6 8-6" />
        </g>
        <path
          fill="#da8071"
          d="M0 500L730 429 814 500 848 512 898 498 972 535 1018 551 1090 526 1112 530 1220 455 1263 449 1270 433 1440 376V960H0Z"
        />
        <path
          fill="#ae5b60"
          d="M0 500L694 445 833 564 872 557 941 578 1042 574 1190 538 1236 503 1281 496 1340 440 1440 410V960H0Z"
        />
        <path fill="url(#sand)" d="M0 567Q730 630 1000 584T1440 552V960H0Z" />
        <path
          fill="#834357"
          d="M1440 453L1375 485 1339 533 1296 544 1262 579 1094 605Q1278 587 1440 648Z"
        />
        <path
          fill="#ffb375"
          d="M1078 592C756 622 1440 603 1122 675S1000 817 1160 960H1440C1198 847 971 785 1182 682S821 626 1078 592Z"
        />
        <path
          fill="url(#shadow)"
          d="M0 457Q526 493 732 612C878 696 1006 667 1114 708L1148 711 1171 741 1204 746 1234 826 1440 893V960H0Z"
        />
        <path fill="#19192e" d="M0 617Q580 575 817 722T1440 839V960H0Z" />
        <g transform="translate(1010 682)">
          <path
            stroke="#34202c"
            strokeWidth="4"
            strokeLinecap="round"
            d="M39 2L48-109"
          />
          <path fill="#291f32" d="M-15-8L-13 5H-4L0-9 9 7H17L14-14Z" />
          <path
            fill="#532f40"
            d="M-11-110Q-27-104-27-82L-24-58-38-5Q-13 3 25-4L20-72 30-61 46-78 44-85 34-82 22-104 11-110Z"
          />
          <path
            fill="#b5654e"
            d="M12-108L20-104 34-82 45-85 46-79 32-71 18-85 24-5 9-6 4-70Z"
          />
          <path
            fill="#241d30"
            d="M-10-106Q-23-95-18-67L-31-8-9-4 4-80 11-107Z"
          />
          <path
            fill="#be7151"
            d="M-16-116Q-15-139 4-135 18-134 17-112L24-100Q-4-84-27-94Z"
          />
          <path fill="#673848" d="M-16-118Q-13-133 3-132L12-115 2-100-25-94Z" />
          <path
            fill="#e29261"
            d="M-24-101Q-63-84-82-100T-135-91Q-107-101-85-89T-23-93Z"
          />
        </g>
        <path fill="#281f33" d="M938 701L999 682 1047 684 1108 711Z" />
        <path filter="url(#grain)" opacity=".13" d="M0 0H1440V960H0z" />
      </svg>
    </div>
  );
}
