import { Linter, RuleTester } from 'eslint';

import plugin from './no-raw-primitive.js';

const rule = plugin.rules['no-raw-primitive'] as unknown as Parameters<RuleTester['run']>[1];

const ruleTester = new RuleTester({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } },
});

const RAW = [{ messageId: 'rawPrimitive' }];
const APP_FILE = 'src/screens/Plant.tsx';
const PACKAGE_FILE = '/repo/NpmPackages/packages/ui-layout/src/Sheet.tsx';

ruleTester.run('no-raw-primitive', rule, {
  valid: [
    { code: "import { View, Text } from 'react-native';" },
    { code: "import type { TextInput } from 'react-native';" },
    { code: "import { type TextInput, View } from 'react-native';" },
    { code: "import type { SvgProps } from 'react-native-svg';" },
    { code: "import { FullPageSheet } from '@dloizides/ui-layout';" },
    { code: "const style = { position: 'absolute' };" },
    { code: "import { Modal } from 'react-native';", filename: PACKAGE_FILE },
    { code: "import { Modal } from 'react-native';", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['Modal'] } }] },
    { code: "const s = { position: 'sticky' };", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['sticky'] } }] },
    { code: "import { Pressable } from 'react-native';", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['Pressable'] } }] },
    { code: "import * as RN from 'react-native'; const os = RN.Platform.OS;" },
    { code: "import type { PressableProps } from 'react-native';" },
    { code: "export { View } from 'react-native';" },
    { code: "const { View } = require('react-native');" },
    { code: "import { Pressable } from 'react-native';", filename: PACKAGE_FILE },
    { code: "export type { PressableProps } from 'react-native';" },
    { code: "import { Modal } from 'react-native';", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['Modal', 'NotAPart'] } }] },
    { code: "const RN = require('react-native'); const os = RN.Platform.OS;" },
  ],
  invalid: [
    { code: "import { Modal } from 'react-native';", errors: RAW },
    { code: "import { View, TextInput } from 'react-native';", errors: RAW },
    { code: "import { Modal as Sheet } from 'react-native';", errors: RAW },
    { code: "import Svg, { Path } from 'react-native-svg';", errors: RAW },
    { code: "const s = { position: 'sticky' };", errors: RAW },
    { code: "import { Modal, TextInput } from 'react-native';", errors: [...RAW, ...RAW] },
    { code: "import { TextInput } from 'react-native';", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['Modal'] } }], errors: RAW },
    { code: "import { Modal } from 'react-native';", filename: 'src/screens/Other.tsx', options: [{ frozen: { [APP_FILE]: ['Modal'] } }], errors: RAW },
    { code: "import { Pressable } from 'react-native';", errors: RAW },
    { code: "import { TouchableOpacity } from 'react-native';", errors: RAW },
    { code: "const { Modal } = require('react-native');", errors: RAW },
    { code: "const RN = require('react-native'); const el = <RN.Modal />;", errors: RAW },
    { code: "import * as RN from 'react-native'; const x = RN.TextInput;", errors: RAW },
    { code: "import * as RN from 'react-native'; const el = <RN.Pressable />;", errors: RAW },
    { code: "import RN from 'react-native'; const el = <RN.Modal />;", errors: RAW },
    { code: "export { Modal } from 'react-native';", errors: RAW },
    { code: "export * from 'react-native-svg';", errors: RAW },
    { code: "export * from 'react-native';", errors: RAW },
    { code: "const s = import('react-native-svg');", errors: RAW },
    { code: "const Svg = require('react-native-svg');", errors: RAW },
    { code: "import { Pressable } from 'react-native';", filename: APP_FILE, options: [{ frozen: { [APP_FILE]: ['Modal'] } }], errors: RAW },
  ],
});

describe('no-raw-primitive message', () => {
  it('with a raw Modal import, names the shared part to use', () => {
    const { messages } = rule.meta as { messages: Record<string, string> };

    const message = messages.rawPrimitive;

    expect(message).toContain('{{part}}');
  });

  it('with a raw Pressable, names Button, IconButton and ListRow', () => {
    const linter = new Linter({ configType: 'eslintrc' });
    linter.defineRule('no-raw-primitive', rule as never);
    linter.defineParser('ts', require('@typescript-eslint/parser'));

    const [message] = linter.verify("import { Pressable } from 'react-native';", {
      parser: 'ts',
      parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
      rules: { 'no-raw-primitive': 'error' },
    });

    expect(message.message).toMatch(/Button.*IconButton.*ListRow/);
  });
});

describe('no-raw-primitive unknown frozen key', () => {
  it('with a frozen key the rule does not know, warns once and still lints', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const linter = new Linter({ configType: 'eslintrc' });
    linter.defineRule('no-raw-primitive', rule as never);
    linter.defineParser('ts', require('@typescript-eslint/parser'));
    const config = {
      parser: 'ts',
      parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
      rules: { 'no-raw-primitive': ['error', { frozen: { [APP_FILE]: ['FutureKey'] } }] },
    } as never;

    const messages = linter.verify("import { Modal } from 'react-native';", config, APP_FILE);
    linter.verify("import { Modal } from 'react-native';", config, APP_FILE);

    expect({ errors: messages.length, warned: warn.mock.calls.filter((call) => String(call[0]).includes('FutureKey')).length }).toEqual({ errors: 1, warned: 1 });
    warn.mockRestore();
  });
});
