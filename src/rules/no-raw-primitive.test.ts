import { RuleTester } from 'eslint';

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
  ],
});

describe('no-raw-primitive message', () => {
  it('with a raw Modal import, names the shared part to use', () => {
    const { messages } = rule.meta as { messages: Record<string, string> };

    const message = messages.rawPrimitive;

    expect(message).toContain('{{part}}');
  });
});
