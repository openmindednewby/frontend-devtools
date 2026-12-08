const SHARED_PARTS = {
  Modal: '@dloizides/ui-layout FullPageSheet or SideSheet',
  TextInput: '@dloizides/ui-forms ThemedTextInput or FormField',
  'react-native-svg': '@dloizides/ui-icons SvgIcon',
  sticky: '@dloizides/ui-layout SideDock, StickyActionBar or StickyPreview',
};
const RN_PRIMITIVES = new Set(['Modal', 'TextInput']);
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
            additionalProperties: { type: 'array', items: { enum: Object.keys(SHARED_PARTS) } },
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

    function report(node, primitive) {
      if (allowed.has(primitive)) return;
      context.report({ node, messageId: 'rawPrimitive', data: { primitive, part: SHARED_PARTS[primitive] } });
    }

    return {
      ImportDeclaration(node) {
        if (node.source.value === 'react-native-svg' && node.importKind !== 'type') {
          report(node, 'react-native-svg');
          return;
        }
        if (node.source.value !== 'react-native') return;
        for (const specifier of node.specifiers) {
          const name = importedName(specifier);
          if (RN_PRIMITIVES.has(name) && !isTypeOnly(node, specifier)) report(specifier, name);
        }
      },
      Property(node) {
        if (isStickyPosition(node)) report(node, 'sticky');
      },
    };
  },
};

export default { rules: { 'no-raw-primitive': rule } };
