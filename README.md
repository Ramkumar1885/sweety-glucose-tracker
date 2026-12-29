# Sweety Blood Glucose Tracker

A small web app for recording blood glucose readings and viewing simple reports.

## Features

- Sign up, log in and log out
- Each user sees only their own readings
- Add, view, edit and delete readings (date, time slot, value in mg/dl)
- Four time slots: Morning fasting, After breakfast, After lunch, After dinner
- Validation with clear messages:
  - value is required and must be a whole number from 40 to 600
  - one reading per slot per day, so at most 4 readings per day
  - date cannot be in the future
- Reports with highest, lowest, average (1 decimal) and number of readings:
  - Daily
  - Month-to-date
  - Monthly (previous month)
- Works on mobile and desktop

## Tech used

- Frontend: React, React Router, Vite
- Backend: Node.js, Express
- Database: PostgreSQL
- Login: JWT, with passwords hashed by bcrypt

## Folder structure

```
client/   React frontend
server/   Express API, database scripts and tests
```

## Install

You need Node.js 22.12 or newer and PostgreSQL.

```
cd server
npm install

cd ../client
npm install
```

## Set up the database

1. Create an empty database named `sweety`, in pgAdmin or with:

   ```
   psql -U postgres -c "CREATE DATABASE sweety;"
   ```

2. In the `server` folder, copy `.env.example` to a new file named `.env` and fill in both values:

   | Variable | What to enter |
   | --- | --- |
   | `DATABASE_URL` | `postgres://USER:PASSWORD@localhost:5432/sweety` with your own PostgreSQL user and password. Special characters in the password must be URL-encoded, for example `@` becomes `%40`. |
   | `JWT_SECRET` | A long random text. To make one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

3. In the `server` folder, create the tables and add the sample data:

   ```
   npm run db:setup
   npm run db:seed
   ```

The seed script creates a demo user with about two months of readings:

- Email: `demo@example.com`
- Password: `Demo@1234`

Running the seed again resets the demo user's readings. Other users are not changed. It is meant for local use only.

## Run the app

Use two terminals.

Backend, on http://localhost:4000:

```
cd server
npm run dev
```

Frontend:

```
cd client
npm run dev
```

Open the address that Vite prints, usually http://localhost:5173.

## Run the tests

Set up the database first, then:

```
cd server
npm test
```

The tests cover validation, report dates, login, readings, reports and keeping users' data separate. They use the database in `.env`, create their own temporary users and remove them at the end.

## API

Requests and responses use JSON. Every route except sign up and login needs the header `Authorization: Bearer <token>`.

| Method | Path | Purpose | Body |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | Create an account, returns a token | `name`, `email`, `password` |
| POST | `/api/auth/login` | Log in, returns a token | `email`, `password` |
| GET | `/api/readings` | List your readings, newest day first | |
| POST | `/api/readings` | Add a reading | `date`, `timeSlot`, `value` |
| PUT | `/api/readings/:id` | Edit a reading | `date`, `timeSlot`, `value` |
| DELETE | `/api/readings/:id` | Delete a reading | |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Report for one day, today if no date is given | |
| GET | `/api/reports/month-to-date` | Report from the 1st of this month to today | |
| GET | `/api/reports/previous-month` | Report for the whole previous month | |

`date` is `YYYY-MM-DD`. `timeSlot` is `morning_fasting`, `after_breakfast`, `after_lunch` or `after_dinner`. `value` is a number.

Errors look like `{ "error": "message" }` with status 400 (invalid input), 401 (not logged in), 404 (not found) or 409 (email, slot or day already used).

## Notes

### Assumptions

- The backend uses its own computer's date for "today", so users are expected to be in the same time zone as the server.
- The Daily report opens on today, and another day can be chosen.
- Passwords need at least 8 characters.
- A login lasts one day. Logging out removes the token from the browser.
- The app records numbers only. It does not say whether a reading is healthy.

### Possible improvements

- Save each user's time zone
- Limit repeated login attempts
- Add password reset and email verification
- Keep the token in an httpOnly cookie instead of localStorage
- Load the readings list in pages when it grows long
- Add automated browser tests
