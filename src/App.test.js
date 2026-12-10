import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('releases rose petals when opening the invitation', () => {
  const { container } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: /tap to enter/i }));

  const petals = Array.from(container.querySelectorAll('.rose-petal'));

  expect(petals).toHaveLength(10);
  expect(new Set(petals.map((petal) => petal.style.left)).size).toBeGreaterThan(6);
  expect(new Set(petals.map((petal) => petal.style.animationDelay)).size).toBeGreaterThan(6);
  expect(new Set(petals.map((petal) => petal.style.getPropertyValue('--petal-drift'))).size).toBeGreaterThan(6);
});
