import { Euler, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import {
  dampAngularVelocity,
  dragRotation,
  dragVelocity,
  flipRotation,
  IDLE_SPIN,
  integrateSpin,
  isFrontFacing,
  restOrientation,
  turnAboutSpinAxis,
  uprightOrientation,
} from './trackball';

const FRONT = new Vector3(0, 0, 1);
const facing = (q: Quaternion) => FRONT.clone().applyQuaternion(q);

describe('dragRotation', () => {
  it('is the identity for no movement', () => {
    expect(dragRotation(0, 0).equals(new Quaternion())).toBe(true);
  });

  it('turns a rightward drag into a turn about the vertical axis', () => {
    const turned = facing(dragRotation(100, 0, 0.01));
    expect(turned.x).toBeGreaterThan(0.8); // the front swings right
    expect(Math.abs(turned.y)).toBeLessThan(1e-6);
  });

  it('turns a downward drag into a forward tilt', () => {
    const turned = facing(dragRotation(0, 100, 0.01));
    expect(turned.y).toBeLessThan(-0.8); // screen y grows downward
  });
});

describe('flipRotation', () => {
  it('reaches the other side at the end and stays upright', () => {
    const start = restOrientation(true);
    const end = flipRotation(start, 1);
    expect(isFrontFacing(start)).toBe(true);
    expect(isFrontFacing(end)).toBe(false);
    expect(Math.abs(facing(end).y - facing(start).y)).toBeLessThan(1e-6);
  });

  it('is the start orientation at t = 0', () => {
    const start = restOrientation(true);
    expect(flipRotation(start, 0).angleTo(start)).toBeLessThan(1e-6);
  });
});

describe('momentum', () => {
  it('estimates angular velocity from a drag sample', () => {
    const omega = dragVelocity(10, 0, 0.016, 0.01);
    expect(omega.y).toBeCloseTo((10 * 0.01) / 0.016);
  });

  it('decays toward zero and never reverses', () => {
    const omega = new Vector3(0, 12, 0);
    for (let frame = 0; frame < 600; frame += 1) dampAngularVelocity(omega, 1 / 60);
    expect(omega.y).toBeGreaterThanOrEqual(0);
    expect(omega.length()).toBeLessThan(0.01);
  });

  it('lets a hard flick carry the card past a full turn', () => {
    const q = restOrientation(true);
    const omega = new Vector3(0, 18, 0);
    let travelled = 0;
    for (let frame = 0; frame < 600; frame += 1) {
      travelled += omega.length() / 60;
      integrateSpin(q, omega, 1 / 60);
      dampAngularVelocity(omega, 1 / 60);
    }
    expect(travelled).toBeGreaterThan(Math.PI * 2);
  });

  it('keeps the quaternion normalised', () => {
    const q = restOrientation(true);
    integrateSpin(q, new Vector3(3, 7, 1), 0.5);
    expect(q.length()).toBeCloseTo(1);
  });
});

describe('restOrientation', () => {
  it('shows the front for the front rest and the back for the back rest', () => {
    expect(isFrontFacing(restOrientation(true))).toBe(true);
    expect(isFrontFacing(restOrientation(false))).toBe(false);
  });
});

describe('idle turntable', () => {
  const UP = new Vector3(0, 1, 0);
  const upOf = (q: Quaternion) => UP.clone().applyQuaternion(q);

  it('stands a tumbled card upright, on the same side', () => {
    const tumbled = new Quaternion().setFromEuler(new Euler(1.1, 0.6, -2.4));
    const upright = uprightOrientation(tumbled);
    expect(upOf(upright).y).toBeGreaterThan(0.99);
    expect(isFrontFacing(upright)).toBe(isFrontFacing(tumbled));
  });

  it('leaves the rest angle where it is', () => {
    const rest = restOrientation(true);
    expect(uprightOrientation(rest).angleTo(rest)).toBeLessThan(1e-6);
  });

  it('angles whichever side shows up, never down', () => {
    expect(facing(restOrientation(true)).y).toBeGreaterThan(0);
    const back = FRONT.clone().negate().applyQuaternion(restOrientation(false));
    expect(back.y).toBeGreaterThan(0);
  });

  it('turns the front to the left without tipping the card', () => {
    const q = restOrientation(true);
    const before = { up: upOf(q).y, x: facing(q).x };
    for (let frame = 0; frame < 120; frame += 1) turnAboutSpinAxis(q, IDLE_SPIN / 60);
    expect(upOf(q).y).toBeCloseTo(before.up);
    expect(facing(q).x).toBeLessThan(before.x);
    expect(q.angleTo(restOrientation(true))).toBeCloseTo(Math.abs(IDLE_SPIN) * 2);
  });

  it('takes more than ten seconds a turn', () => {
    expect((2 * Math.PI) / Math.abs(IDLE_SPIN)).toBeGreaterThan(10);
  });
});
