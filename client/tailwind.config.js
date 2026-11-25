/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        jira: {
          blue: '#0052cc',
          navy: '#172b4d',
          subtle: '#6b778c',
          bg: '#f4f5f7',
          border: '#dfe1e6',
        },
      },
    },
  },
  plugins: [],
}
