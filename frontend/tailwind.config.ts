import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: {
          50: '#FFFDF8',
          100: '#FAF6EE',
          200: '#F2ECE0',
        },
        ink: '#101828',
        sticky: {
          DEFAULT: '#FFD43B',
          hover: '#FCC419',
        },
        cobalt: {
          DEFAULT: '#1D4ED8',
          hover: '#1E40AF',
        },
        mint: {
          DEFAULT: '#2DD4BF',
          dark: '#0D9488',
        },
        navy: {
          950: '#0B111E',
          900: '#101828',
          800: '#1D2939',
          700: '#344054',
        },
        brand: {
          DEFAULT: '#1D4ED8',
          hover: '#1E40AF',
          soft: '#EFF6FF',
        },
        emerald: {
          500: '#10B981',
          600: '#059669',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        brutal: '4px 4px 0px #101828',
        'brutal-sm': '2px 2px 0px #101828',
        'brutal-lg': '6px 6px 0px #101828',
        card: '3px 3px 0px #101828',
        elevated: '5px 5px 0px #101828',
      },
    },
  },
  plugins: [],
};

export default config;
