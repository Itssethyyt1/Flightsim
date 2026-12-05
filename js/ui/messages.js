// Centre-screen messages, the scenery status line and error reporting.
const byId = (id) => document.getElementById(id);

export function showMessage(title, detail = '') {
  const box = byId('message');
  box.querySelector('strong').textContent = title;
  box.querySelector('span').textContent = detail;
  box.hidden = !title;
}

export const hideMessage = () => showMessage('');
export const setStatus = (text) => { byId('scenery-status').textContent = text; };

export function showError(text) {
  const box = byId('error');
  box.textContent = `Something went wrong: ${text}`;
  box.hidden = false;
}
