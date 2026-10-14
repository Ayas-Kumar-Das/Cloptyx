// Request identity is the cache boundary: account/tenant checks are never reused
// for a different HTTP request, and entries disappear when the request is collected.
export function memoizeRequest<Request extends object, Result>(load: (request: Request) => Promise<Result>) {
  const pending = new WeakMap<Request, Promise<Result>>();
  return (request: Request): Promise<Result> => {
    const existing = pending.get(request);
    if (existing) return existing;
    const operation = Promise.resolve().then(() => load(request));
    pending.set(request, operation);
    return operation;
  };
}

// Share only concurrent work. Settled successes and failures are removed so that
// reconnection, revocation, and transient failures remain retryable.
export function singleFlight<Result>() {
  const pending = new Map<string, Promise<Result>>();
  return (key: string, load: () => Promise<Result>): Promise<Result> => {
    const existing = pending.get(key);
    if (existing) return existing;
    const operation = Promise.resolve().then(load).finally(() => pending.delete(key));
    pending.set(key, operation);
    return operation;
  };
}
