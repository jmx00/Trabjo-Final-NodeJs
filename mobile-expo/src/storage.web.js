export async function getItemAsync(key) {
  return window.localStorage.getItem(key);
}

export async function setItemAsync(key, value) {
  window.localStorage.setItem(key, value);
}

export async function deleteItemAsync(key) {
  window.localStorage.removeItem(key);
}
