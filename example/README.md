# Example app

An Expo app that shows `ReCaptchaProvider`, `useReCaptcha()`, typed error codes and `AbortSignal`. It imports the library straight from `../src`, so changes to the library show up with fast refresh.

```bash
cd example
npm install
npm start   # then press i / a, or scan the QR code with Expo Go
```

It works out of the box with a public demo key registered for `smitvalture.in`. To use your own key, copy `.env.example` to `.env` and fill it in.

`react-native-webview` ships with Expo Go, so you don't need a custom dev build.
