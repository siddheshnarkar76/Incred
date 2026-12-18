const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const { connectDB, closeDB } = require('../config/db');
const User = require('../models/User');
const Book = require('../models/Book');

const seedUsers = [
  { name: 'Clara Vance', role: 'librarian' },
  { name: 'Arjun Mehta', role: 'member' },
  { name: 'Maya Lin', role: 'member' },
];

const seedBooks = [
  {
    title: 'The Clockwork Orchard',
    author: 'Eleanor Finch',
    description: 'A quiet village discovers mechanical fruit trees buried beneath an abandoned conservatory.',
    totalCopies: 4,
  },
  {
    title: 'Lanterns Over Silverwater',
    author: 'Julian Mercer',
    description: 'Two ferrymen chart the shifting fogs and forgotten islands of an inland sea.',
    totalCopies: 3,
  },
  {
    title: 'Notes from a Paper Observatory',
    author: 'Sora Takahashi',
    description: 'Essays on amateur astronomy, hand-drawn star maps, and winter nights.',
    totalCopies: 2,
  },
  {
    title: 'The Baker of Rue Descartes',
    author: 'Henriette Moreau',
    description: 'A neighbourhood bakery becomes the unexpected archive of lost letters.',
    totalCopies: 5,
  },
  {
    title: 'Glassblowing for Beginners',
    author: 'Tomasz Kowalski',
    description: 'An illustrated guide to studio safety, annealing, and shaping molten glass.',
    totalCopies: 3,
  },
  {
    title: 'Signals in the Cedar',
    author: 'Nadia Okafor',
    description: 'Forestry researchers decode decades-old brass markers left along mountain trails.',
    totalCopies: 2,
  },
  {
    title: 'The Quiet Cartographer',
    author: 'Mateo Alvarez',
    description: 'A mapmaker is commissioned to draw a town that refuses to stay in one place.',
    totalCopies: 1,
  },
  {
    title: 'Winter at Kestrel Point',
    author: 'Freya Lindqvist',
    description: 'A lighthouse keeper records a season of storms and migrating seabirds.',
    totalCopies: 1,
  },
  {
    title: 'Algebra of Everyday Objects',
    author: 'Devendra Kulkarni',
    description: 'Playful puzzles exploring symmetry in tiles, knots, and kitchenware.',
    totalCopies: 1,
  },
  {
    title: 'The Porcelain Telegraph',
    author: 'Clara Whitfield',
    description: 'A mystery set inside a nineteenth-century coastal railway station.',
    totalCopies: 1,
  },
  {
    title: 'Rainwater & Ink',
    author: 'Hana Kobayashi',
    description: 'Short stories about calligraphy, bookbinding, and second-hand bookshops.',
    totalCopies: 1,
  },
  {
    title: 'The Seventh Greenhouse',
    author: 'Lucas Lindholm',
    description: 'A botanical illustrator uncovers an uncatalogued fern in a municipal garden.',
    totalCopies: 1,
  },
];

const seedDatabase = () => {
  try {
    const db = connectDB();

    const runSeed = db.transaction(() => {
      let usersInserted = 0;
      for (const userData of seedUsers) {
        const existing = User.findOneByNameAndRole(userData.name, userData.role);
        if (!existing) {
          User.create(userData);
          usersInserted += 1;
        }
      }

      let booksInserted = 0;
      for (const bookData of seedBooks) {
        const existing = Book.findOneByTitleAndAuthor(bookData.title, bookData.author);
        if (!existing) {
          Book.create(bookData);
          booksInserted += 1;
        }
      }

      return { usersInserted, booksInserted };
    });

    const { usersInserted, booksInserted } = runSeed();
    const totalUsers = User.count();
    const totalBooks = Book.count();

    console.log(
      `Seed complete. Inserted ${usersInserted} user(s) and ${booksInserted} book(s).`
    );
    console.log(`Database totals -> Users: ${totalUsers}, Books: ${totalBooks}`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    closeDB();
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
