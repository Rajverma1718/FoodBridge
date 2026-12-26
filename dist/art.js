export function foodArt(kind = 'meal') {
    return `
        <svg
            viewBox="0 0 480 260"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <ellipse
                cx="245"
                cy="220"
                rx="155"
                ry="19"
                fill="#24382b"
                opacity=".12"
            />

            ${
                kind === 'bakery'
                    ? `
                        <path
                            d="M104 165c-30-45 0-85 45-70 22-47 69-44 87-8 38-26 82 0 76 38 51-1 63 52 32 69H131z"
                            fill="#ad682d"
                        />

                        <path
                            d="M125 159c-18-31 9-55 33-39 19-46 51-42 69-6 36-32 65-4 64 31 47-8 49 31 34 35H142z"
                            fill="#e8b164"
                        />

                        <path
                            d="m168 129 12 38m44-44 13 44m40-26 12 32"
                            stroke="#fff0c3"
                            stroke-width="9"
                            stroke-linecap="round"
                        />
                    `
                    : kind === 'produce'
                    ? `
                        <ellipse
                            cx="245"
                            cy="177"
                            rx="139"
                            ry="37"
                            fill="#b98d58"
                        />

                        <path
                            d="M108 169h275l-26 53H137z"
                            fill="#bc945f"
                        />

                        <circle
                            cx="177"
                            cy="139"
                            r="40"
                            fill="#cb5332"
                        />

                        <circle
                            cx="243"
                            cy="130"
                            r="47"
                            fill="#e9b74b"
                        />

                        <circle
                            cx="311"
                            cy="145"
                            r="39"
                            fill="#93ac4c"
                        />

                        <path
                            d="m172 104 9-21 8 22m44-15 17-18 3 24m44 17 24-22-6 24"
                            stroke="#466b3a"
                            stroke-width="10"
                            fill="none"
                        />
                    `
                    : `
                        <ellipse
                            cx="241"
                            cy="149"
                            rx="155"
                            ry="79"
                            fill="#fdfbf1"
                        />

                        <ellipse
                            cx="241"
                            cy="149"
                            rx="128"
                            ry="58"
                            fill="#dedfc9"
                        />

                        <path
                            d="M142 149q25-64 88-30l-5 66q-65 13-83-36"
                            fill="#d3a94e"
                        />

                        <path
                            d="M226 114q75-35 118 26-2 44-115 46z"
                            fill="#b65f2d"
                        />

                        <g fill="#719547">
                            <circle cx="274" cy="124" r="15" />
                            <circle cx="306" cy="141" r="18" />
                            <circle cx="264" cy="158" r="18" />
                        </g>

                        <g
                            stroke="#fbdf90"
                            stroke-width="4"
                        >
                            <path d="m155 140 52 9m-45 9 46 6m-39-36 43 10" />
                        </g>
                    `
            }
        </svg>
    `;
}

export const heroArt = `
    <svg
        viewBox="0 0 540 420"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Illustration of a bowl of shared food"
    >
        <circle
            cx="284"
            cy="202"
            r="155"
            fill="#d6deaf"
        />

        <path
            d="M52 220q65-62 128-35l55 46-37 50-95-8z"
            fill="#bc805e"
        />

        <path
            d="m400 193 106-41 34 80-108 46-63-35z"
            fill="#dca37c"
        />

        <ellipse
            cx="278"
            cy="204"
            rx="145"
            ry="64"
            fill="#f8f5de"
        />

        <path
            d="M134 205h288q-17 133-144 135-126-2-144-135"
            fill="#f6efcf"
        />

        <path
            d="M160 231q109 50 234 0"
            stroke="#d9cfa8"
            stroke-width="4"
            fill="none"
        />

        <ellipse
            cx="277"
            cy="199"
            rx="121"
            ry="43"
            fill="#b69542"
        />

        <path
            d="M179 197q22-54 61-6m7-4q25-63 58-2m-3 13q28-61 68-4"
            stroke="#729348"
            stroke-width="22"
            fill="none"
        />

        <g fill="#ce673e">
            <circle cx="211" cy="193" r="16" />
            <circle cx="283" cy="205" r="14" />
            <circle cx="336" cy="190" r="15" />
        </g>

        <path
            d="m247 112 10 33m42-50-6 36m42-8-14 26"
            stroke="#fffdf3"
            stroke-width="6"
            stroke-linecap="round"
        />

        <path
            d="M99 280q41-36 88-13l33 24-17 28-47-13-40 10"
            fill="#cf9671"
        />

        <path
            d="m394 273-36 18 13 31 59-17 58-6"
            fill="#dca37c"
        />
    </svg>
`;