# SplitMate

[Baca dalam Bahasa Indonesia](README.md) | **English**

> Split bills fairly and transparently, based on what each person actually ordered.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-18.18+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)

SplitMate is a bill-splitting web app. It **only calculates and displays** each share; it does not process or verify payments. The interface is in Indonesian.

## Features

- Create, view, update, and delete bills, participants, and items
- Assign an item to one person or split it evenly among several
- Proportional tax, service charge, and discount (percentage or fixed amount)
- Largest remainder rounding, so participant totals always add up to the grand total
- Bill history with title search and date filter
- Copy, share, and export the summary as PDF

## Getting Started

### Prerequisites

- Node.js 18.18 or later
- A running PostgreSQL server

### Installation

```bash
git clone https://github.com/Kalsaarnmy/Inanda_kalsa_50424567_3IA12.git
cd splitmate
npm install
```

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/splitmate"
```

Set up the database and start the app:

```bash
npx prisma migrate dev --name init
npm run dev
```

| Service | URL |
| --- | --- |
| Web app | http://localhost:5173 |
| REST API | http://localhost:3001 |

## Usage

1. Enter the bill title and date.
2. Add participants.
3. Add items with price and quantity, then select who shared each one.
4. Add tax, service charge, or discount if any.
5. Click **Hitung split** (calculate), then **Simpan bill** (save).

## Calculation Example

| Participant | Own item | Shared item | Tax 10% | Service 5% | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 40,000 | 15,000 | 5,500 | 2,750 | **63,250** |
| B | 50,000 | 15,000 | 6,500 | 3,250 | **74,750** |

Grand total: **IDR 138,000**. Percentages are calculated from the subtotal.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/bills?q=&from=&to=` | List and search bills |
| `GET` | `/api/bills/:id` | Get bill details |
| `POST` | `/api/bills` | Create a bill |
| `PUT` | `/api/bills/:id` | Update a bill, its participants, and items |
| `DELETE` | `/api/bills/:id` | Delete a bill |
| `POST` | `/api/calculate` | Calculate the split |

## Project Structure

```text
splitmate/
├── prisma/
│   └── schema.prisma    # Database models
├── server/
│   ├── index.js         # REST API
│   ├── calc.js          # Split logic
│   └── calc.test.js     # Unit tests
├── src/
│   ├── App.jsx          # Main UI
│   ├── main.jsx
│   └── style.css
├── index.html
├── vite.config.js
└── package.json
```

## Testing

```bash
npm test
```

## Roadmap

- [ ] Registration and login (JWT + bcrypt)
- [ ] Per-user bill ownership
- [ ] Deployment

> **Note:** authentication is not implemented yet, so anyone who opens the app can access every bill. Do not use sensitive data on a public deployment.

## Author

**Inanda Kalsa**
