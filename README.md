# SMSCatapulte TypeScript SDK

Send and track SMS through your own SMSCatapulte API and Android Termux relay.
Requires Node.js 18 or later. ESM and CommonJS are supported.

```sh
npm install @smscatapulte/sdk-ts
```

```ts
import { SmsCatapulte, SmsCatapulteError } from "@smscatapulte/sdk-ts";

const sms = new SmsCatapulte({
  baseUrl: process.env.SMSCATAPULTE_URL!,
  apiKey: process.env.SMSCATAPULTE_API_KEY!,
  timeoutMs: 30_000,
});

const result = await sms.send({
  to: "+33612345678",
  message: 'Bonjour "Nicolas" !\nVotre rendez-vous est confirmé.',
  metadata: { reference: "appointment-123" },
});
const detail = await sms.get(result.id);
const page = await sms.list({ status: "sent", limit: 20, offset: 0 });
```

`to` uses E.164 format, and `message` contains 1–480 characters without NUL.
`list()` returns `{ data, count, limit, offset }`; `count` is the number of results
in the current page, not the total number of matching messages.

The server API key is for trusted backend applications. Keep it out of browser
bundles. Phone keys beginning with `sc_device_` are restricted to the device API;
they cannot be used with this SDK. Registering a new phone also requires the
server API key in the Termux installer. Existing registered phones keep their keys.

Statuses are `pending`, `dispatched`, `sent`, and `failed`. `sent` means the phone's
send command succeeded; it is not a carrier delivery receipt. The SDK does not
automatically retry requests. After a timeout during `send`, verify the server
state before retrying, because the first request may already have created an SMS.

Failures throw `SmsCatapulteError`, with `statusCode`, `type`, and `message`.
Types include `configuration_error`, `validation_error`, `api_error`, `timeout`,
`network_error`, and `invalid_response`. Configuration errors are detected before
requests; `invalid_response` means an HTTP success contained malformed JSON.

CommonJS: `const { SmsCatapulte } = require("@smscatapulte/sdk-ts");`

## Development

```sh
npm ci
npm run typecheck
npm test
```

Tests use a mocked transport and never contact a phone or send real SMS.
