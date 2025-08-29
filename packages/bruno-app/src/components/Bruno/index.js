import React from 'react';

const Bruno = ({ width = 240 }) => {
  return (
    <svg
      width={width}
      viewBox="0 0 220 260"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bruno, personaje en forma de O azul saludando"
    >
      <defs>
        {/* Degradados azules */}
        <linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2096F3" />
          <stop offset="55%" stopColor="#1976D2" />
          <stop offset="100%" stopColor="#1357AD" />
        </linearGradient>
        <linearGradient id="gBlueDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1357AD" />
          <stop offset="100%" stopColor="#0D47A1" />
        </linearGradient>

        {/* Guantes / botas */}
        <linearGradient id="gWhite" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDEFF3" />
        </linearGradient>

        {/* Sombra suave */}
        <filter id="softShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodOpacity="0.25" />
        </filter>

        {/* Bisel interno de la O */}
        <radialGradient id="gInner" cx="50%" cy="45%" r="60%">
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E9EEF6" stopOpacity="0.85" />
        </radialGradient>
      </defs>

      {/* --- Cuerpo principal: O --- */}
      <g filter="url(#softShadow)">
        {/* aro exterior */}
        <circle cx="110" cy="86" r="70" fill="url(#gBlue)" stroke="#0D47A1" strokeWidth="6" />
        {/* agujero interior con leve luz */}
        <circle cx="110" cy="86" r="34" fill="url(#gInner)" />
      </g>

      {/* --- Falda/base circular (ligero vuelo) --- */}
      <g transform="translate(0, 110)" filter="url(#softShadow)">
        <path
          d="M36 18c14-14 56-22 74-22s60 8 74 22c5 5 5 12 0 17-14 14-56 23-74 23S50 49 36 35c-5-5-5-12 0-17Z"
          fill="url(#gBlue)"
          stroke="url(#gBlueDark)"
          strokeWidth="5"
        />
      </g>

      {/* --- Brazo izquierdo (saludando) --- */}
      <g transform="translate(-6, -2)">
        <path
          d="M40 86c-20-8-28 10-17 22 9 10 24 8 32 2"
          fill="none"
          stroke="url(#gBlueDark)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* puño / muñeca */}
        <ellipse cx="58" cy="112" rx="13" ry="10" fill="url(#gWhite)" stroke="#D7DBE3" />
        {/* mano alzada con dedos */}
        <g transform="translate(20,48)">
          <path
            d="M30 44c-6 4-7 12-1 17 7 6 18 4 23-3 4-6 3-13-4-16"
            fill="url(#gWhite)"
            stroke="#D7DBE3"
            strokeWidth="2"
          />
          {/* dedos */}
          <path d="M40 16c-1-7 8-10 10-3M33 18c-1-7 8-10 10-3M26 22c-1-7 8-10 10-3" stroke="#E0E4EA" strokeWidth="4" strokeLinecap="round" fill="none"/>
          {/* pulgar */}
          <path d="M52 36c6-1 10 4 8 9" stroke="#E0E4EA" strokeWidth="4" strokeLinecap="round" fill="none"/>
        </g>
      </g>

      {/* --- Brazo derecho (mano en la cadera) --- */}
      <g transform="translate(8, 0)">
        <path
          d="M170 92c16-6 21 8 12 16-7 7-18 8-29 4"
          fill="none"
          stroke="url(#gBlueDark)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* muñeca */}
        <ellipse cx="149" cy="114" rx="13" ry="10" fill="url(#gWhite)" stroke="#D7DBE3" />
        {/* mano apoyada */}
        <path
          d="M132 118c8-9 21-9 28-2 4 4 1 10-3 12-7 3-16 2-25-3z"
          fill="url(#gWhite)"
          stroke="#D7DBE3"
          strokeWidth="2"
        />
      </g>

      {/* --- Piernas --- */}
      <g transform="translate(0, 146)">
        <path d="M88 0v54" stroke="url(#gBlueDark)" strokeWidth="16" strokeLinecap="round" />
        <path d="M132 0v54" stroke="url(#gBlueDark)" strokeWidth="16" strokeLinecap="round" />
      </g>

      {/* --- Botas --- */}
      <g transform="translate(0, 198)" filter="url(#softShadow)">
        {/* bota izq */}
        <path
          d="M54 0c-10 0-18 7-18 16v4c0 9 11 16 24 16h22c10 0 16-5 16-12 0-10-12-15-21-15H54Z"
          fill="url(#gWhite)"
          stroke="#D7DBE3"
          strokeWidth="3"
        />
        {/* bota der */}
        <path
          d="M120 0c-10 0-21 5-21 15 0 7 6 12 16 12h22c13 0 24-7 24-16v-4c0-9-8-16-18-16h-23Z"
          fill="url(#gWhite)"
          stroke="#D7DBE3"
          strokeWidth="3"
        />
      </g>

      {/* Línea base de mesa/suelo sutil */}
      <ellipse cx="110" cy="246" rx="86" ry="8" fill="#E9EDF4" opacity="0.7" />
    </svg>
  );
};


export default Bruno;
