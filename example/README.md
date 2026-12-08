# Example app

An Expo app that shows `ReCaptchaProvider`, `useReCaptcha()`, typed error codes and `AbortSignal`. It imports the library straight from `../src`, so changes to the library show up with fast refresh.

```bash
cd example
npm install
cp .env.example .env   # add your v3 site key and the domain it's registered for
npm start              # then press i / a, or scan the QR code with Expo Go
```

`react-native-webview` ships with Expo Go, so you don't need a custom dev build.
