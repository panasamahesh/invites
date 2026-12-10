import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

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

test('plays and mutes a generated instrumental from the music button', async () => {
  const originalAudioContext = window.AudioContext;
  const createGainNode = () => ({
    gain: {
      setValueAtTime: jest.fn(),
      setTargetAtTime: jest.fn(),
      exponentialRampToValueAtTime: jest.fn(),
    },
    connect: jest.fn(),
  });
  const createOscillator = () => ({
    frequency: { setValueAtTime: jest.fn() },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  });
  let masterGain;
  const audioContext = {
    currentTime: 0,
    destination: {},
    state: 'running',
    createGain: jest.fn(() => {
      const gainNode = createGainNode();
      if (!masterGain) masterGain = gainNode;
      return gainNode;
    }),
    createOscillator: jest.fn(createOscillator),
    resume: jest.fn().mockResolvedValue(),
    close: jest.fn().mockResolvedValue(),
  };
  window.AudioContext = jest.fn(() => audioContext);

  const { unmount } = render(<App />);
  try {
    fireEvent.click(screen.getByRole('button', { name: /tap to enter/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Play music' }));
    });
    expect(screen.getByRole('button', { name: 'Mute music' })).toHaveAttribute('aria-pressed', 'true');
    expect(audioContext.createOscillator).toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Mute music' }));
    });
    expect(screen.getByRole('button', { name: 'Play music' })).toHaveAttribute('aria-pressed', 'false');
    expect(masterGain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, 0.08);
  } finally {
    unmount();
    window.AudioContext = originalAudioContext;
  }
});
