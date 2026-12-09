import test from 'node:test';
import assert from 'node:assert/strict';

import { readPlayerTheme, writePlayerTheme } from './playerTheme';

function installFakeStorage() {
  const store = new Map<string, string>();
  const original = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, String(value)); },
      removeItem: (key: string) => { store.delete(key); },
    },
  });
  return {
    store,
    restore() {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        writable: true,
        value: original,
      });
    },
  };
}

test('未设置时默认 modern 主题', () => {
  const fake = installFakeStorage();
  try {
    assert.equal(readPlayerTheme(), 'modern');
  } finally {
    fake.restore();
  }
});

test('写入 retro 后可读回 retro，写回 modern 后恢复默认', () => {
  const fake = installFakeStorage();
  try {
    writePlayerTheme('retro');
    assert.equal(fake.store.get('openmusic:player-theme'), 'retro');
    assert.equal(readPlayerTheme(), 'retro');
    writePlayerTheme('modern');
    assert.equal(fake.store.has('openmusic:player-theme'), false);
    assert.equal(readPlayerTheme(), 'modern');
  } finally {
    fake.restore();
  }
});

test('非法值回落到 modern', () => {
  const fake = installFakeStorage();
  try {
    fake.store.set('openmusic:player-theme', 'neon');
    assert.equal(readPlayerTheme(), 'modern');
    fake.store.set('openmusic:player-theme', '');
    assert.equal(readPlayerTheme(), 'modern');
  } finally {
    fake.restore();
  }
});

test('localStorage 不可用时读写不抛错且回落 modern', () => {
  const original = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
    },
  });
  try {
    assert.equal(readPlayerTheme(), 'modern');
    assert.doesNotThrow(() => writePlayerTheme('retro'));
    assert.doesNotThrow(() => writePlayerTheme('modern'));
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: original,
    });
  }
});
