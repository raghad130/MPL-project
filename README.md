# Charity Clinics Booking

University of Petra · Modern Programming Language (601316)

Residents can check which charity clinics accept requests, choose a preferred date and manage their requests from one account. The directory uses three fictional clinics. The app records a request. Only the clinic could confirm a visit, and this classroom prototype has no connection to a real clinic.

## Run locally

Use a recent Node.js version (22.12+ or 24/26) and a running MongoDB Community server. Open the folder containing app.js in VS Code and use PowerShell.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Open http://localhost:8080 after the MongoDB connection message. Stop with Ctrl+C. Use npm.cmd run dev to restart automatically during editing. On macOS or Linux use npm instead of npm.cmd.

The default database is charity_clinics at 127.0.0.1 on port 27017. An optional local .env file can set MONGODB_URI, PORT and SESSION_SECRET. Keep credentials private. The server generates a random session secret by default and stores sessions in process memory. Sign in again after a restart. MongoDB keeps the account and bookings.

If the connection fails, check the MongoDB service in Windows Services. Compass is a database viewer. If port 8080 is busy, set $env:PORT = "8081" in PowerShell before starting and use port 8081 in the browser.

## Implementation

| Feature | Implementation |
| --- | --- |
| Pages and navigation | Express renders EJS templates. Shared partials load Bootstrap 5.3.0 from jsDelivr with local fallback on load error, plus portal.css. |
| Registration | routes/auth.js validates fields and rejects duplicate email addresses. User stores a bcrypt hash. |
| Login and dashboard | Successful login creates a fresh session. middleware/auth.js loads the user and protects /account and /bookings. |
| Clinic directory | GET /search and GET /clinics share a controller that reads q, specialty and availability. The same route works with JavaScript disabled. data/clinics.js supplies the list. |
| Booking CRUD | routes/bookings.js checks the clinic, date in Amman, age, email and optional notes. It derives the specialty from the chosen clinic. |
| Preference | GET /preferences offers light and dark themes and two text sizes. POST /preferences saves the theme and textSize cookies for 30 days or clears both. The footer can adjust size separately. |
| Support | POST /contactUs stores validated messages in the messages collection. It sends no email. |

### Data and ownership

One User can have many Booking documents. Each booking stores the owner's ObjectId in userId. Message documents are independent because guests can submit questions. Use fictional information only.

| Action | Route | MongoDB operation through Mongoose |
| --- | --- | --- |
| Create | POST /bookings/new | Booking.create using the session user ID |
| Read | GET /bookings/my | Booking.find filtered by userId |
| Open edit form | GET /bookings/:id/edit | Booking.findOne by ID and owner |
| Update | POST /bookings/:id/edit | Booking.findOneAndUpdate by ID and owner |
| Delete | POST /bookings/:id/delete | Booking.findOneAndDelete by ID and owner |

The short BK reference is for display. Routes use the full MongoDB ID. A successful form submission redirects to a GET page so refreshing the page does not create another request. Existing bookings from the former temporary array cannot be recovered after that process exits.

## Tests and limitations

The test command runs tests/app.test.js. It creates a uniquely named mpl_test_ database on the local MongoDB server and drops that test database after the run. To use a different test server, set TEST_MONGODB_URI in the shell. Use a disposable development server. Tests cover validation, cross-account access, CRUD, authentication, search, preferences and contact messages.

The project is for local demonstrations. It has no clinic approval workflow, appointment capacity tracking or production session store. Do not enter real health information. Review the team details in routes/about.js before publishing.

## Credits and disclosure

The team supplied the original project, clinic content, authentication and page templates. Bootstrap's license is in public/vendor. See package.json and package-lock.json for the other dependencies. ChatGPT assisted with integration, interface design, code changes including MongoDB bookings, search, preferences and contact handling, tests and documentation. The team should verify the implementation and describe its actual use of assistance in the course report.

## Dashboard and directory

My account (/account) displays the total number of requests for the current account and the earliest requested date from today onward in Amman. The direct request form shares validation and markup with the regular booking form. An edit link opens the next request. The directory combines a specialty dropdown, availability and free text. The team branch search-and-dashboard inspired these features. They were adapted to the MongoDB booking model and the existing session format. The branch itself has not been merged.

The team contribution "MPL project - Phase 2 (14-15)" supplied the theme cookie and Preferences page design approach, Bootstrap CDN setup and responsive navigation pattern. This version adapts those features to the shared portal, including cookie validation, text size, reset controls, and custom dark styles. The shared search controller is in controllers/search.js. Login stores the current user ID in req.session.userId and middleware loads the account into res.locals.currentUser.
