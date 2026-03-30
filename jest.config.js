module.exports = {
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { module: 'commonjs', jsx: 'react-jsx' } }],
  },
  testMatch: ['**/__tests__/**/*.test.ts'],
};
