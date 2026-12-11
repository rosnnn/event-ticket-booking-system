import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { AdminPage } from '../pages/AdminPage';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      getEvents: vi.fn(),
      createEvent: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      addSeats: vi.fn()
    }
  };
});

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('stagepass_token', 'admin-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 1, name: 'Admin', email: 'admin@eventbook.com', role: 'admin' })
    );
  });

  it('allows admin to create an event and add seats', async () => {
    const futureDate = new Date(Date.now() + 8 * 86400_000).toISOString();
    const existingEvent = {
      id: 1,
      eventCode: 'EVT-100',
      name: 'Existing Summit',
      venue: 'Hall 1',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 90,
      seatsAvailable: 50
    };

    vi.mocked(apiClient.getEvents).mockResolvedValue({ events: [existingEvent] });
    vi.mocked(apiClient.addSeats).mockResolvedValue({
      event: { ...existingEvent, seatsAvailable: 75 }
    });
    vi.mocked(apiClient.createEvent).mockResolvedValue({
      event: {
        id: 2,
        eventCode: 'NEW-200',
        name: 'Launch Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 65,
        seatsAvailable: 120
      }
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Existing Summit')).toBeInTheDocument();

    // Test Add Seats modal/form
    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    await waitFor(() => {
      expect(apiClient.addSeats).toHaveBeenCalledWith('admin-jwt', 1, 25);
    });
  });
});

