import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      login: vi.fn(),
      register: vi.fn()
    }
  };
});

describe('Auth Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('submits login form with entered credentials', async () => {
    vi.mocked(apiClient.login).mockResolvedValue({
      token: 'jwt-token',
      user: { id: 1, name: 'Alex', email: 'alex@example.com', role: 'user' }
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(apiClient.login).toHaveBeenCalledWith({
        email: 'alex@example.com',
        password: 'Password123'
      });
    });
  });

  it('submits registration form with name, email, and password', async () => {
    vi.mocked(apiClient.register).mockResolvedValue({
      token: 'jwt-token',
      user: { id: 2, name: 'Maya', email: 'maya@example.com', role: 'user' }
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Maya');
    await user.type(screen.getByLabelText(/email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(apiClient.register).toHaveBeenCalledWith({
        name: 'Maya',
        email: 'maya@example.com',
        password: 'Secret123'
      });
    });
  });
});

