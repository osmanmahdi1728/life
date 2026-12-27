// Helpers shared by the project demos.
const Kit = {
  $: (id) => document.getElementById(id),

  // Builds an element. Text is always set as text, never as HTML.
  el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  },

  button(label, onClick, className = 'btn') {
    const node = Kit.el('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  },

  say(text) {
    Kit.$('live').textContent = text;
  },

  money: (n, cents = false) => `$${n.toLocaleString('en-CA', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`,
};
