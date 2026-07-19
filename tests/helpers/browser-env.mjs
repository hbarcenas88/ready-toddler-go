export class MemoryStorage {
  #values = new Map();

  constructor(entries = {}) {
    Object.entries(entries).forEach(([key, value]) => this.setItem(key, value));
  }

  get length() {
    return this.#values.size;
  }

  key(index) {
    return Array.from(this.#values.keys())[index] ?? null;
  }

  getItem(key) {
    const normalizedKey = String(key);
    return this.#values.has(normalizedKey) ? this.#values.get(normalizedKey) : null;
  }

  setItem(key, value) {
    const normalizedKey = String(key);
    this.#values.set(normalizedKey, String(value));
    if (!Object.hasOwn(this, normalizedKey)) {
      Object.defineProperty(this, normalizedKey, {
        configurable: true,
        enumerable: true,
        get: () => this.getItem(normalizedKey)
      });
    }
  }

  removeItem(key) {
    const normalizedKey = String(key);
    this.#values.delete(normalizedKey);
    delete this[normalizedKey];
  }

  clear() {
    Array.from(this.#values.keys()).forEach((key) => this.removeItem(key));
  }
}

export function installMinimalBrowserEnvironment(entries = {}) {
  const storage = new MemoryStorage(entries);
  globalThis.localStorage = storage;
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
    clearInterval,
    clearTimeout,
    confirm: () => true,
    setInterval,
    setTimeout
  };
  globalThis.Audio ??= class {
    pause() {}
    play() { return Promise.resolve(); }
  };
  return { storage };
}
