import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react/*',
                'react-dom',
                'react-dom/*',
                'react-router-dom',
                '@xyflow/*',
                'zustand',
                'zustand/*',
                'dexie',
                'sonner',
                'lucide-react',
                'motion',
                'motion/*',
                'recharts',
                '@/components/*',
                '@/pages/*',
                '@/features/*',
                '@/stores/*',
                '@/storage/*',
              ],
              message:
                'Simulation engine must remain framework-independent and must not import UI, React, React Flow, Zustand, or Dexie modules.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
