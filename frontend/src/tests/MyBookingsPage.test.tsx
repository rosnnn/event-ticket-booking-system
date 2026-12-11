import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { MyBookingsPage } from '../pages/MyBookingsPage';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn()
    }
  };
});

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('stagepass_token', 'fake-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 2, name: 'Alex', email: 'alex@example.com', role: 'user' })
    );
  });

  it('shows Cancel button only on confirmed upcoming bookings and cancels on click', async () => {
    const futureDate = new Date(Date.now() + 5 * 86400_000).toISOString();
    const pastDate = new Date(Date.now() - 2 * 86400_000).toISOString();

    vi.mocked(apiClient.getMyBookings).mockResolvedValue({
      bookings: [
        {
          id: 1,
          userId: 2,
          eventId: 10,
          tickets: 2,
          totalPrice: 100,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: 10,
            eventCode: 'UP-1',
            name: 'Upcoming Gala',
            venue: 'Opera House',
            category: 'theatre',
            dateTime: futureDate,
            ticketPrice: 50
          }
        },
        {
          id: 2,
          userId: 2,
          eventId: 11,
          tickets: 1,
          totalPrice: 40,
          bookedAt: new Date().toISOString(),
          status: 'cancelled',
          event: {
            id: 11,
            eventCode: 'CAN-2',
            name: 'Already Cancelled Show',
            venue: 'Club B',
            category: 'concert',
            dateTime: futureDate,
            ticketPrice: 40
          }
        },
        {
          id: 3,
          userId: 2,
          eventId: 12,
          tickets: 1,
          totalPrice: 30,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: 12,
            eventCode: 'PAST-3',
            name: 'Past Conference',
            venue: 'Hall C',
            category: 'conference',
            dateTime: pastDate,
            ticketPrice: 30
          }
        }
      ]
    });

    vi.mocked(apiClient.cancelBooking).mockResolvedValue({
      booking: {
        id: 1,
        userId: 2,
        eventId: 10,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        event: {
          id: 10,
          eventCode: 'UP-1',
          name: 'Upcoming Gala',
          venue: 'Opera House',
          category: 'theatre',
          dateTime: futureDate,
          ticketPrice: 50
        }
      }
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Upcoming Gala')).toBeInTheDocument();
    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Past Conference')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    await waitFor(() => {
      expect(apiClient.cancelBooking).toHaveBeenCalledWith('fake-jwt', 1);
    });
  });
});

