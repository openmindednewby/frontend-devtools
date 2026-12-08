const SHARED_PARTS = {
  Modal: '@dloizides/ui-layout FullPageSheet or SideSheet',
  TextInput: '@dloizides/ui-forms ThemedTextInput or FormField',
  'react-native-svg': '@dloizides/ui-icons SvgIcon',
  sticky: '@dloizides/ui-layout SideDock, StickyActionBar or StickyPreview',
  Pressable: '@dloizides/ui-buttons Button or IconButton, ui-layout ListRow or Tabs, ui-media AssetTile (a scrim belongs to ui-layout SideSheet)',
  'react-native': 'named imports, so each primitive meets its shared ui-* part',
};
const RN_PRIMITIVES = new Map([
  ['Modal', 'Modal'],
  ['TextInput', 'TextInput'],
  ['Pressable', 'Pressable'],
  ['TouchableOpacity', 'Pressable'],
  ['TouchableHighlight', 'Pressable'],
  ['TouchableWithoutFeedback', 'Pressable'],
]);
const RN = 'react-native';
const SVG = 'react-native-svg';
const PACKAGE_PATH = /\/NpmPackages\/packages\//;
const BACKSLASH = String.fromCharCode(92);

function toPosix(path) {
  return String(path).split(BACKSLASH).join('/');
}

function relativeFile(context) {
  const filename = toPosix(context.filename ?? context.getFilename());
  const cwd = toPosix(context.cwd ?? context.getCwd()).replace(/\/$/, '');
  return filename.startsWith(`${cwd}/`) ? filename.slice(cwd.length + 1) : filename;
}

function isTypeOnly(declaration, specifier) {
  return declaration.importKind === 'type' || specifier?.importKind === 'type';
}

function importedName(specifier) {
  if (specifier.type !== 'ImportSpecifier') return undefined;
  return specifier.imported.name ?? specifier.imported.value;
}

const warnedKeys = new Set();

function warnUnknownKeys(keys) {
  for (const key of keys) {
    if (key in SHARED_PARTS || warnedKeys.has(key)) continue;
    warnedKeys.add(key);
    console.warn(`no-raw-primitive: frozen key "${key}" is unknown to this version and is ignored; known keys: ${Object.keys(SHARED_PARTS).join(', ')}`);
  }
}

function requiredModule(init) {
  if (init?.type !== 'CallExpression' || init.callee.type !== 'Identifier' || init.callee.name !== 'require') return undefined;
  const [arg] = init.arguments;
  return arg?.type === 'Literal' ? arg.value : undefined;
}

function propertyName(node) {
  return node.key?.name ?? node.key?.value;
}

function isStickyPosition(node) {
  const key = node.key?.name ?? node.key?.value;
  return key === 'position' && node.value?.type === 'Literal' && node.value.value === 'sticky';
}

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'UI-PKG-FIRST-1: app code never uses a raw primitive that a shared ui-* part wraps. Frozen files keep only the primitives listed for them.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          frozen: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      rawPrimitive: '{{primitive}} is a raw primitive in app code; use {{part}} (UI-PKG-FIRST-1). A missing part is built in the package first.',
    },
  },
  create(context) {
    const file = relativeFile(context);
    if (PACKAGE_PATH.test(toPosix(context.filename ?? context.getFilename()))) return {};
    const allowed = new Set((context.options[0]?.frozen ?? {})[file] ?? []);
    warnUnknownKeys(allowed);

    const namespaces = new Set();
    const members = [];

    function report(node, name) {
      const key = RN_PRIMITIVES.get(name) ?? name;
      if (allowed.has(key)) return;
      context.report({ node, messageId: 'rawPrimitive', data: { primitive: name, part: SHARED_PARTS[key] } });
    }

    function reportPrimitive(node, name) {
      if (RN_PRIMITIVES.has(name)) report(node, name);
    }

    return {
      ImportDeclaration(node) {
        if (node.importKind === 'type') return;
        if (node.source.value === SVG) {
          report(node, SVG);
          return;
        }
        if (node.source.value !== RN) return;
        for (const specifier of node.specifiers) {
          if (specifier.type !== 'ImportSpecifier') namespaces.add(specifier.local.name);
          else if (!isTypeOnly(node, specifier)) reportPrimitive(specifier, importedName(specifier));
        }
      },
      VariableDeclarator(node) {
        const source = requiredModule(node.init);
        if (source === SVG) report(node, SVG);
        if (source !== RN) return;
        if (node.id.type === 'Identifier') namespaces.add(node.id.name);
        if (node.id.type !== 'ObjectPattern') return;
        for (const property of node.id.properties) {
          if (property.type === 'Property') reportPrimitive(property, propertyName(property));
        }
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type' || !node.source) return;
        if (node.source.value === SVG) report(node, SVG);
        if (node.source.value !== RN) return;
        for (const specifier of node.specifiers) {
          if (specifier.exportKind !== 'type') reportPrimitive(specifier, specifier.local.name ?? specifier.local.value);
        }
      },
      ExportAllDeclaration(node) {
        if (node.exportKind !== 'type' && (node.source.value === SVG || node.source.value === RN)) report(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && node.source.value === SVG) report(node, SVG);
      },
      MemberExpression(node) {
        if (node.object.type === 'Identifier' && !node.computed) members.push({ node, owner: node.object.name, name: node.property.name });
      },
      JSXMemberExpression(node) {
        if (node.parent.type === 'JSXOpeningElement' && node.object.type === 'JSXIdentifier') {
          members.push({ node, owner: node.object.name, name: node.property.name });
        }
      },
      'Program:exit'() {
        for (const member of members) {
          if (namespaces.has(member.owner)) reportPrimitive(member.node, member.name);
        }
      },
      Property(node) {
        if (isStickyPosition(node)) report(node, 'sticky');
      },
    };
  },
};

export default { rules: { 'no-raw-primitive': rule } };
