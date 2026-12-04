import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import {
  dampAngularVelocity,
  dragRotation,
  dragVelocity,
  flipRotation,
  integrateSpin,
  isFrontFacing,
  restOrientation,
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
