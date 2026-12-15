import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1e3a5f',
        accent: '#0d9488',
        surface: '#f8f7f4',
        ink: '#1a1a1a',
        muted: '#9ca3af',
        gold: '#d97706',
      },
      fontFamily: {
        display: ['Lato', 'sans-serif'],
        body: ['Source Sans Pro', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '4px',
        md: '4px',
        lg: '8px',
      },
    },
  },
  plugins: [],
};

export default config;
