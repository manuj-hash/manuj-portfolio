/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        black: '#000000',
        burgundy: {
          DEFAULT: '#590B18',
          900: '#3D0810',
          800: '#4D0A14',
          700: '#590B18',
          600: '#6E0E1C',
        },
        crimson: {
          DEFAULT: '#A4162A',
          600: '#8E1224',
          700: '#A4162A',
          500: '#B81E34',
        },
        ruby: {
          DEFAULT: '#DC3545',
          600: '#C72E3E',
        },
        rose: {
          DEFAULT: '#F08080',
          400: '#F08080',
          300: '#F5A0A0',
        },
        warmwhite: '#F5E9E9',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.8s ease-out forwards',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
        'silk': 'silkFlow 16s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        silkFlow: {
          '0%, 100%': { transform: 'translateX(0) translateY(0)' },
          '50%': { transform: 'translateX(-3%) translateY(-2%)' },
        },
      },
    },
  },
  plugins: [],
};
