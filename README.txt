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
    src/data.ts          prices, opening hours, addresses, phone, the booking link, and the kart, racing, games and party info
    src/pages            the words and layout of each page
    src/index.css        colors, fonts and buttons
    src/world            the 3D jungle, dinosaurs, karts, start line and camera
                         (show.ts and trike.ts are the karts on the Rides page, games.ts is the trampoline and playground on the Games page)
    3d-models            the scripts that sculpted the dinosaurs, karts and plants. You can ignore this folder. It is
                         here so the models can be changed later (the file paths inside point at the computer they
                         were made on).

ABOUT THE BOOKING

  The site does not take bookings itself. Every Book button opens the track's own booking page in a new tab.
  The address is LINK.book in src/data.ts.

CHECK WITH THE BUSINESS FIRST

  Prices, opening hours, what each track offers, the toddler price and party prices.
  This is an unofficial concept, so get their OK before putting it online under their name.
