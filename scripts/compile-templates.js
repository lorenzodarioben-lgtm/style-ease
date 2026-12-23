import { compile } from '@vue/compiler-dom';

const TEMPLATE = /^ {2}template: `([^`]*)`/m;

// Components keep their markup in `template` strings. This turns each one into a render function
// during the build, so visitors download neither Vue's template compiler nor the time it takes.
export function compileTemplates() {
  return {
    name: 'compile-templates',
    transform(code, id) {
      const file = id.replace(/\\/g, '/');

      if (!/\/src\/js\/.+\.js$/.test(file) || /\.test\.js$/.test(file)) {
        return null;
      }

      const match = code.match(TEMPLATE);

      if (!match) {
        return null;
      }

      const template = match[1].replace(/\\\\/g, '\\');
      const compiled = compile(template, {
        hoistStatic: true,
        mode: 'module',
        prefixIdentifiers: false
      });

      return {
        code:
          compiled.code.replace('export function render', 'function renderTemplate') +
          '\n' +
          code.replace(match[0], () => '  render: renderTemplate'),
        map: null
      };
    }
  };
}
