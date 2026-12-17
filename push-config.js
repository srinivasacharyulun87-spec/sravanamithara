/* push-config.js : settings for REAL push notifications (sent by a server, even when the app is closed).
   Real push needs a server that YOU run or rent. This app has none, so the two values below are empty
   and the "Connect to push server" button stays switched off.

   WHAT YOU NEED (see README.md, section "Real push"):
     1. A VAPID key pair (free to make). Put ONLY the PUBLIC key below. Never put the private key in any file of this app.
     2. A small server (a free Cloudflare Worker, Firebase Cloud Messaging or your own) that
          - accepts  POST  <serverUrl>/subscribe  with the browser's subscription as JSON,
          - stores it, and later sends a Web Push message to it signed with the PRIVATE key.
     3. A message body like  {"title":"...","body":"...","url":"./#festivals"}  (sw.js shows it).
   Until both values are filled, nothing is sent and nothing is promised. */
window.PUSH_CONFIG = {
  vapidPublicKey: '',   // example: 'BEl62iUYgUivxIkv69yViEuiBIa-...'   (public key only)
  serverUrl: ''         // example: 'https://sravanamithra-push.your-name.workers.dev'
};
