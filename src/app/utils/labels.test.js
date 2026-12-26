import { findVisibleLabels } from './labels';

const rect = (x, y) => ({ x, y, width: 50, height: 10 });

describe('findVisibleLabels', () => {
  test('重なるラベルは先に渡したものだけを表示する', () => {
    expect(findVisibleLabels([rect(0, 0), rect(40, 5), rect(100, 0)])).toEqual([true, false, true]);
  });

  test('隠したラベルとだけ重なるラベルは表示する', () => {
    expect(findVisibleLabels([rect(0, 0), rect(40, 0), rect(80, 0)])).toEqual([true, false, true]);
  });

  test('辺が接しているだけのラベルは両方表示する', () => {
    expect(findVisibleLabels([rect(0, 0), rect(50, 0), rect(0, 10)])).toEqual([true, true, true]);
  });
});
