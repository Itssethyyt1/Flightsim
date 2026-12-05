// Asks for the Cesium ion token and keeps it in this browser only.
const KEY = 'flightsim.cesiumIonToken';

export const savedToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const saveToken = (token) => { try { localStorage.setItem(KEY, token); } catch { /* private window */ } };
export const forgetToken = () => { try { localStorage.removeItem(KEY); } catch { /* private window */ } };

export function askForToken(message = '') {
  const dialog = document.getElementById('token-dialog');
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('input');
  dialog.querySelector('.error').textContent = message;
  dialog.hidden = false;
  input.focus();
  return new Promise((resolve) => {
    form.onsubmit = (event) => {
      event.preventDefault();
      const token = input.value.trim();
      if (token.length < 20) {
        dialog.querySelector('.error').textContent = 'That looks too short to be a token.';
        return;
      }
      saveToken(token);
      input.value = '';
      dialog.hidden = true;
      resolve(token);
    };
  });
}
