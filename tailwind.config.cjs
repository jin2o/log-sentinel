/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palette principale - Dark modern
        surface: {
          900: '#0B0C10', // Sfondo principale
          800: '#1F2833', // Sfondo secondario
          700: '#2A3A4A', // Elementi UI
          600: '#374A5E', // Bordi/separatori
          500: '#465B71', // Hover stati
        },
        // Colore primario - Verde Minecraft modernizzato
        primary: {
          DEFAULT: '#45A29E',
          light: '#66FCF1',
          dark: '#2A7A76',
          glow: 'rgba(102, 252, 241, 0.3)',
        },
        // Colori funzionali
        success: '#10B981',
        warning: '#F59E0B',
        danger: '#EF4444',
        info: '#3B82F6',
        // Testo
        text: {
          primary: '#F5F5F5',
          secondary: '#A0AEC0',
          muted: '#64748B',
        },
        // Accenti
        accent: {
          cyan: '#06B6D4',
          purple: '#8B5CF6',
          pink: '#EC4899',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'glow': '0 0 20px rgba(102, 252, 241, 0.15)',
        'glow-lg': '0 0 40px rgba(102, 252, 241, 0.2)',
        'inner-light': 'inset 0 1px 0 rgba(255,255,255,0.1)',
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
        '3xl': '20px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(102, 252, 241, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(102, 252, 241, 0.4)' },
        }
      }
    },
  },
  plugins: [],
}