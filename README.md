# @itswade/retry-kit

Retry async functions with exponential backoff, jitter and `AbortSignal` support.
Zero dependencies, typed, ESM and CommonJS.

## Install

```bash
npm install @itswade/retry-kit
# or
pnpm add @itswade/retry-kit
# or
yarn add @itswade/retry-kit
```

## Usage

```ts
import { retry, RetryError } from "@itswade/retry-kit";

const controller = new AbortController();

try {
  const res = await retry(
    async ({ signal }) => {
      const r = await fetch("https://api.example.com/data", { signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    },
    {
      retries: 5,
      initialDelay: 250,
      shouldRetry: (error) => !String(error).includes("HTTP 4"),
      onRetry: ({ attempt, delay }) =>
        console.warn(`retry #${attempt} in ${delay}ms`),
      signal: controller.signal,
    },
  );
} catch (error) {
  if (error instanceof RetryError) console.error(error.attempts, error.errors);
}
```

## API

### `retry(fn, options?)`

Calls `fn({ attempt, signal })` until it resolves or all attempts fail.

| Option         | Type                                  | Default  | Description                          |
| -------------- | ------------------------------------- | -------- | ------------------------------------ |
| `retries`      | `number`                              | `3`      | Total attempts, including the first  |
| `initialDelay` | `number`                              | `200`    | Delay before the first retry, in ms  |
| `factor`       | `number`                              | `2`      | Backoff multiplier                   |
| `maxDelay`     | `number`                              | `30000`  | Cap for a single delay, in ms        |
| `jitter`       | `"full" \| "none"`                    | `"full"` | Randomise delays                     |
| `shouldRetry`  | `(error, attempt) => boolean`         | always   | Return `false` to stop               |
| `onRetry`      | `({ error, attempt, delay }) => void` |          | Called before each wait              |
| `signal`       | `AbortSignal`                         |          | Cancels waiting and further attempts |

Throws `RetryError` (with `attempts` and `errors`) when every attempt fails, or the signal's reason when aborted.

### `computeDelay(attempt, options?)` and `sleep(ms, signal?)`

The building blocks, exported for reuse.

## License

MIT
