export const storeLink = '/?store=1';

export function consumeStoreLink() {
  const url = new URL(window.location.href);
  if (url.searchParams.get('store') !== '1') return false;

  // Leave the camera hash intact and avoid reopening the dialog on reload.
  url.searchParams.delete('store');
  window.history.replaceState(window.history.state, '', url);
  return true;
}
