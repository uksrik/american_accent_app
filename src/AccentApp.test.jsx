import { fireEvent, render, screen } from '@testing-library/react';
import AccentApp from './AccentApp';

describe('AccentApp', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders primary navigation tabs', () => {
    render(<AccentApp />);

    expect(screen.getByRole('button', { name: /lessons/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /progress/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /idioms/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /review/i })).toBeInTheDocument();
  });

  it('shows idioms locked state for new users', () => {
    render(<AccentApp />);

    fireEvent.click(screen.getByRole('button', { name: /idioms/i }));

    expect(screen.getByText(/no idioms unlocked yet/i)).toBeInTheDocument();
    expect(screen.getByText(/complete your first lesson/i)).toBeInTheDocument();
  });

  it('shows progress dashboard content', () => {
    render(<AccentApp />);

    fireEvent.click(screen.getByRole('button', { name: /progress/i }));

    expect(screen.getByText(/daily practice goal/i)).toBeInTheDocument();
    expect(screen.getByText(/adaptive next lesson/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson performance/i)).toBeInTheDocument();
  });
});
