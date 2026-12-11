import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { EventsPage } from '../pages/EventsPage';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      getEvents: vi.fn(),
      searchEvents: vi.fn(),
      bookTickets: vi.fn()
    }
  };
});

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('stagepass_token', 'fake-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 2, name: 'Alex', email: 'alex@example.com', role: 'user' })
    );
  });

  it('displays upcoming events and disables Book button when sold out or already started', async () => {
    const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
    const pastDate = new Date(Date.now() - 2 * 86400_000).toISOString();

    vi.mocked(apiClient.getEvents).mockResolvedValue({
      events: [
        {
          id: 1,
          eventCode: 'CON-1',
          name: 'Open Concert',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 50,
          seatsAvailable: 20
        },
        {
          id: 2,
          eventCode: 'CON-2',
          name: 'Sold Out Show',
          venue: 'Side Stage',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 60,
          seatsAvailable: 0
        },
        {
          id: 3,
          eventCode: 'SPO-3',
          name: 'Started Match',
          venue: 'Stadium',
          category: 'sports',
          dateTime: pastDate,
          ticketPrice: 40,
          seatsAvailable: 15
        }
      ]
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Open Concert')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();
    expect(screen.getByText('Started Match')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out|started/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('lets user search events and book selected number of tickets', async () => {
    const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
    const openEvent = {
      id: 1,
      eventCode: 'CON-1',
      name: 'Open Concert',
      venue: 'Main Hall',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 20
    };

    vi.mocked(apiClient.getEvents).mockResolvedValue({ events: [openEvent] });
    vi.mocked(apiClient.searchEvents).mockResolvedValue({ events: [openEvent] });
    vi.mocked(apiClient.bookTickets).mockResolvedValue({
      booking: {
        id: 10,
        userId: 2,
        eventId: 1,
        tickets: 3,
        totalPrice: 150,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: { ...openEvent }
      }
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await screen.findByText('Open Concert');
    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(apiClient.bookTickets).toHaveBeenCalledWith('fake-jwt', 1, 3);
    });
  });
});

