import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSidePanel, isNarrowScreen, isSidewaysPhone } from '../../src/config/layout.js';
import { extendMethod, extensible } from '../../src/core/extensible.js';
import { TAU, seconds } from '../../src/core/units.js';

test('an extensible function behaves like the original until extended', () => {
  const greet = extensible((name) => `Hello ${name}`);
  assert.equal(greet('Blue'), 'Hello Blue');
});

test('extensions stack, each wrapping the one before', () => {
  const greet = extensible((name) => `Hello ${name}`);
  greet.extend((base) => (name) => base(name) + '!');
  greet.extend((base) => (name) => base(name).toUpperCase());
  assert.equal(greet('Blue'), 'HELLO BLUE!');
});

test('current() is a snapshot that later extensions do not change', () => {
  const count = extensible(() => 1);
  const before = count.current();
  count.extend((base) => () => base() + 1);
  assert.equal(before(), 1);
  assert.equal(count(), 2);
});

test('extended methods keep their object', () => {
  const pet = {
    name: 'Oreo',
    speak() {
      return this.name;
    },
  };
  extendMethod(
    pet,
    'speak',
    (base) =>
      function speak() {
        return base.call(this) + ' says meow';
      },
  );
  assert.equal(pet.speak(), 'Oreo says meow');
});

test('layout rules tell phones and computers apart', () => {
  assert.equal(hasSidePanel(1280), true);
  assert.equal(hasSidePanel(390), false);
  assert.equal(isNarrowScreen(390, 780), true);
  assert.equal(isNarrowScreen(1280, 720), false);
  assert.equal(isSidewaysPhone(844, 390), true);
  assert.equal(isSidewaysPhone(1280, 720), false);
});

test('units are what they say', () => {
  assert.equal(TAU, Math.PI * 2);
  assert.equal(seconds(1.5), 1.5);
});
