// Must match the closing transition in product.css.
const CLOSE_MS = 240;

// Leave hook for a <transition> around a <dialog>. Closing it first hands the page and the focus
// straight back, and the browser then fades the dialog out before Vue removes it.
export function closeDialog(element, done) {
  if (typeof element.close === 'function' && element.open) {
    element.close();
  }

  setTimeout(done, CLOSE_MS);
}
