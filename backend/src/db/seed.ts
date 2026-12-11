import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';
import { EventRepository } from '../repositories/EventRepository';
import { UserRepository } from '../repositories/UserRepository';
import { hashPassword } from '../utils/password';
import { initializeDatabase } from './database';

/**
 * Seeds default admin/demo user accounts and sample upcoming events idempotently.
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  if (!userRepo.findByEmail('admin@eventbook.com')) {
    userRepo.create({
      name: 'Admin Organizer',
      email: 'admin@eventbook.com',
      passwordHash: await hashPassword('Admin@123'),
      role: 'admin'
    });
  }

  if (!userRepo.findByEmail('user@eventbook.com')) {
    userRepo.create({
      name: 'Alex Rivera',
      email: 'user@eventbook.com',
      passwordHash: await hashPassword('User@123'),
      role: 'user'
    });
  }

  const daysFromNow = (days: number, hour = 19): string => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Neon Symphony',
      venue: 'Grand Civic Amphitheatre',
      category: 'concert',
      dateTime: daysFromNow(7, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140
    },
    {
      eventCode: 'CNF-2026-02',
      name: 'AI & Systems Engineering Summit',
      venue: 'Metro Convention Hall B',
      category: 'conference',
      dateTime: daysFromNow(14, 9),
      ticketPrice: 149.0,
      seatsAvailable: 85
    },
    {
      eventCode: 'SPO-2026-03',
      name: 'National Basketball Finals',
      venue: 'Apex Downtown Arena',
      category: 'sports',
      dateTime: daysFromNow(21, 18),
      ticketPrice: 120.0,
      seatsAvailable: 6
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Orchestra',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: daysFromNow(28, 19),
      ticketPrice: 65.0,
      seatsAvailable: 42
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Acoustic Horizon Festival',
      venue: 'Harborfront Pavilion',
      category: 'concert',
      dateTime: daysFromNow(35, 17),
      ticketPrice: 55.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'CNF-2026-06',
      name: 'Product Craft & Design Forum',
      venue: 'Innovation Loft',
      category: 'conference',
      dateTime: daysFromNow(42, 10),
      ticketPrice: 95.0,
      seatsAvailable: 110
    }
  ];

  for (const evt of sampleEvents) {
    if (!eventRepo.findByEventCode(evt.eventCode)) {
      eventRepo.create(evt);
    }
  }
}

if (require.main === module) {
  const db = initializeDatabase(env.dbPath);
  seedDatabase(db)
    .then(() => {
      console.log(`Database seeded successfully at ${env.dbPath}`);
      db.close();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      db.close();
      process.exit(1);
    });
}

