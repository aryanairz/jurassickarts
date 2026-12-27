JURASSIC KARTS CONCEPT SITE

website
  The finished site. Upload everything in this folder to a web host (Netlify, Vercel, GitHub Pages) to put it online.
  It will not open by double clicking index.html, because browsers block that for sites with many files.
  For double clicking, use the separate file called "Jurassic Karts.html".

code
  The code the site is built from. You need Node.js installed (nodejs.org). In a terminal, inside this folder:
    npm install        gets the parts it needs (once)
    npm run dev        opens a live version that updates as you edit
    npm run build      makes a new finished site in a folder called dist
    npm run one-file   makes a new single file you can double click

  Where things are:
    src/data.ts          prices, opening hours, addresses, phone, links and the racing info
    src/lib/booking.ts   how the booking works: steps, start times, totals
    src/pages            the words and layout of each page (Book.tsx is the booking page)
    src/index.css        colors, fonts and buttons
    src/world            the 3D jungle, dinosaurs, karts, start line and camera
    3d-models            the scripts that sculpted the dinosaurs, karts and plants. You can ignore this folder. It is
                         here so the models can be changed later (the file paths inside point at the computer they
                         were made on).

ABOUT THE BOOKING

  It is a working demo. It remembers a booking in the visitor's own browser, and sends and charges nothing.
  To take real bookings, either point the Book buttons at the track's own booking page (the address is LINK.book in
  src/data.ts), or have a developer connect src/lib/booking.ts to their booking system.
  The start times are samples made from the opening hours. A few are shown as taken so you can see how that looks.

CHECK WITH THE BUSINESS FIRST

  Prices, opening hours, what each track offers, the toddler price and party prices.
  This is an unofficial concept, so get their OK before putting it online under their name.
