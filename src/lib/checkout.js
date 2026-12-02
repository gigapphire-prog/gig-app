// Starts a hosted Stripe checkout. Inside the builder preview the app is framed, so the
// tab is opened synchronously on the click before the session request is awaited.
export async function launchCheckout(createSession) {
  const isFramed = window.self !== window.top;
  const checkoutTab = isFramed ? window.open('', '_blank') : null;
  if (isFramed && !checkoutTab) {
    throw new Error('Allow popups to continue to checkout.');
  }
  if (checkoutTab) checkoutTab.opener = null;

  try {
    const url = await createSession();
    if (!url) throw new Error('Checkout could not be started.');
    if (checkoutTab) checkoutTab.location.replace(url);
    else window.location.assign(url);
  } catch (error) {
    checkoutTab?.close();
    throw error;
  }
}