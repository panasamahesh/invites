import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('releases rose petals when opening the invitation', () => {
  const { container } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: /tap to enter/i }));

  const petals = Array.from(container.querySelectorAll('.rose-petal'));
  const sparkles = Array.from(container.querySelectorAll('.spark-particle'));

  expect(petals).toHaveLength(10);
  expect(petals.every((petal) => parseFloat(petal.style.getPropertyValue('--petal-size')) >= 28)).toBe(true);
  expect(petals.map((petal) => petal.style.left)).toEqual(
    Array.from({ length: 10 }, (_, index) => `${index * 10}%`)
  );
  expect(petals.map((petal) => petal.style.animationDuration)).toEqual([
    '5s',
    '10s',
    '5s',
    '10s',
    '5s',
    '10s',
    '5s',
    '10s',
    '5s',
    '10s',
  ]);
  expect(new Set(petals.map((petal) => petal.style.animationDelay)).size).toBeGreaterThan(6);
  expect(new Set(petals.map((petal) => petal.style.getPropertyValue('--petal-drift'))).size).toBeGreaterThan(6);
  expect(sparkles).toHaveLength(24);
  expect(new Set(sparkles.map((sparkle) => sparkle.style.left)).size).toBeGreaterThan(18);
});
