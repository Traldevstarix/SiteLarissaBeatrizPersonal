/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        purple: {
          950: '#0f0a1a',
          900: '#1a0f2e',
          800: '#2d1b4e',
          700: '#4a2580',
          600: '#6b35b8',
          500: '#7B2CBF',
          400: '#9d4edd',
          300: '#c77dff',
          200: '#e0aaff',
          100: '#f3d9ff',
        },
        pink: {
          500: '#ff006e',
          400: '#ff4d94',
          300: '#ff80b5',
        },
        gold: {
          500: '#ffd60a',
          400: '#ffe566',
        }
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: 0 },
          '100%': { transform: 'translateY(0)', opacity: 1 },
        },
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'mesh-purple': 'radial-gradient(at 40% 20%, #7B2CBF 0px, transparent 50%), radial-gradient(at 80% 0%, #ff006e 0px, transparent 50%), radial-gradient(at 0% 50%, #9d4edd 0px, transparent 50%)',
      }
    },
  },
  plugins: [],
}
