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
    public/data/content.json   every word, price, link and opening hour. The admin page edits this file.
    src/admin            the admin page
    cms                  what can be edited (schema.ts) and the part that signs in and saves (server.ts)
    src/pages            the words and layout of each page
    src/index.css        colors, fonts and buttons
    src/world            the 3D jungle, dinosaurs, karts, start line and camera
                         (show.ts and trike.ts are the karts on the Karts page, games.ts is the trampoline and playground on the Games page)
    3d-models            the scripts that sculpted the dinosaurs, karts and plants. You can ignore this folder. It is
                         here so the models can be changed later (the file paths inside point at the computer they
                         were made on).

CHANGING THE WEBSITE: THE ADMIN PAGE

  Run npm run dev, then open the address it shows with /admin at the end.
  The first time, it asks you to choose a password. After that:
    pick a page on the left, change it, check the preview, then press Publish.
  You can change all text, prices, hours, links and menu names, and add locations, games, sections, pictures and pages.
  The 3D scenes, colors and layout are not editable there.
  Old versions keeps the last 50 published versions.

  Forgot the password? Delete the file .cms/auth.json (next to the code folder) and open /admin again.
  Never upload or share the .cms folder.

  The admin page needs the saving part (cms/server.ts) running. A host that only serves files shows the site fine,
  but nothing can be saved there. To put a change online that way, publish it here, run npm run build and upload dist.

ABOUT THE BOOKING

  The site does not take bookings itself. Every Book button opens the track's own booking page in a new tab.
  Change the address in the admin page, under Contact and links.

CHECK WITH THE BUSINESS FIRST

  Prices, opening hours, what each track offers, the toddler price and party prices.
  This is an unofficial concept, so get their OK before putting it online under their name.
