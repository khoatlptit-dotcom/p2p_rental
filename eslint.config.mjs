import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'client/node_modules/**/*', 'client/dist/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
